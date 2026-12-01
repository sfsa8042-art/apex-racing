"use client";
import { useCopy } from "../../shared/i18n/react";

/**
 * LiveTrackMap v6 — performance-optimized.
 *
 * Key perf fixes vs v5:
 *  • Static SVG layer (track, kerbs, trajectory, ribbon, corners, sectors) is
 *    memoized with useMemo and does NOT depend on cursor → reused as the same
 *    element tree on cursor moves, so React skips deep-diffing hundreds of nodes.
 *  • Cursor is rAF-throttled internally → reacts at most once per frame instead
 *    of on every mousemove event.
 *  • Trajectory segment count is capped (~120) regardless of lap length.
 *  Only the car + trail layer re-renders while scrubbing.
 */

import { useMemo, useEffect, useRef, useState, useCallback } from "react";
import { lapFractions, valueAt } from "@/lib/telemetry/display";
import { getSmoothedLine, getCircuit } from "@/lib/tracks/geometry";
import { deriveTrackPath } from "@/lib/telemetry/trackpath";
import { getOfficialTrack } from "@/lib/tracks/officialPaths";
import { cn } from "@/lib/utils";
import type { Vec2 } from "@/lib/tracks/geometry";
import type { TelemetryRow, SegmentAnalysis, DeltaResult } from "@/types/telemetry";

const W = 1000, H = 580, PAD = 55;
const MAX_SEG = 120;                       // cap trajectory segments
function sv(v: Vec2): [number, number]   { return [v.x * W, (1 - v.y) * H]; }
function sxy(x: number, y: number): [number, number] { return [x * W, (1 - y) * H]; }

/**
 * Speed: sequential, perceptually ordered — upper range (0.44–1.0) of cividis
 * (Nuñez, Anderton & Renslow 2018). Luminance increases monotonically with speed,
 * ≥ 3.6:1 against the asphalt, no red/green (reserved for brake/loss and the brand).
 */
const SPEED_STOPS: [number, number, number][] = [
  [0x70,0x71,0x73],[0x8a,0x87,0x79],[0xa6,0x9d,0x75],[0xc4,0xb5,0x6c],[0xe4,0xcf,0x5b],[0xfe,0xe8,0x38],
];
export const SPEED_GRADIENT = `linear-gradient(90deg,${SPEED_STOPS.map(c=>`rgb(${c.join(",")})`).join(",")})`;
function spdClr(t: number): string {
  t = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const p = t * (SPEED_STOPS.length - 1), i = Math.min(SPEED_STOPS.length - 2, Math.floor(p)), f = p - i;
  const a = SPEED_STOPS[i], b = SPEED_STOPS[i + 1];
  return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * f)).join(",")})`;
}
/** Time vs reference: diverging around zero — loss red, neutral grey, gain teal (as in the delta chart). */
export const DELTA_GRADIENT = "linear-gradient(90deg,#2dd4bf,#52525b,#f87171)";
function deltaClr(ds: number, maxAbs: number): string {
  const t = Math.max(-1, Math.min(1, maxAbs > 0 ? ds / maxAbs : 0));
  const mix = (a: number[], b: number[], f: number) => a.map((v, j) => Math.round(v + (b[j] - v) * f));
  const neutral = [82, 82, 91], loss = [248, 113, 113], gain = [45, 212, 191];
  const c = t >= 0 ? mix(neutral, loss, t) : mix(neutral, gain, -t);
  return `rgba(${c.join(",")},${(0.22 + 0.4 * Math.abs(t)).toFixed(2)})`;
}
/** Row at a lap fraction, by recorded distance (same source as the charts). */
function rowAtFrac<T extends { lapDist?: number }>(rows: T[], x: number[], f: number): T | undefined {
  let lo = 0, hi = x.length - 1;
  if (hi < 0) return undefined;
  while (lo < hi) { const m = (lo + hi) >> 1; if (x[m] < f) lo = m + 1; else hi = m; }
  return rows[lo];
}
const CORNER_CLR:Record<string,string>={};  // corners are neutral; type is given in text, selection uses the accent

function mkPath(pts:Vec2[],skip=1,close=false):string{
  if(pts.length<2)return "";
  const s=pts.filter((_,i)=>i%skip===0);
  const [x0,y0]=sv(s[0]);let d=`M ${x0.toFixed(1)} ${y0.toFixed(1)}`;
  for(let i=1;i<s.length;i++){const [px,py]=sv(s[i-1]),[cx,cy]=sv(s[i]);
    d+=` Q ${px.toFixed(1)} ${py.toFixed(1)}, ${((px+cx)/2).toFixed(1)} ${((py+cy)/2).toFixed(1)}`;}
  if(close)d+=" Z";return d;
}
function trackNormal(track:Vec2[],idx:number):[number,number]{
  const n=track.length,pt=track[idx],nxt=track[(idx+2)%n];
  const dx=nxt.x-pt.x,dy=nxt.y-pt.y,len=Math.sqrt(dx*dx+dy*dy)||1e-6;
  return [-dy/len,dx/len];
}
function smoothSignal(vals:number[],window=9):number[]{
  if(vals.length<3)return vals;
  const half=Math.floor(window/2);
  return vals.map((_,i)=>{let sum=0,cnt=0;
    for(let k=-half;k<=half;k++){const j=i+k;if(j>=0&&j<vals.length){sum+=vals[j];cnt++;}}
    return sum/cnt;});
}
function smoothPath(pts:Vec2[],samples=5):Vec2[]{
  if(pts.length<3)return pts;
  const out:Vec2[]=[];const n=pts.length;
  for(let i=0;i<n-1;i++){
    const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(n-1,i+2)];
    for(let s=0;s<samples;s++){const t=s/samples,t2=t*t,t3=t2*t;
      out.push({
        x:0.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),
        y:0.5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3),
      });}}
  return out;
}

/** Cap-aware trajectory synthesis. */
function synthTraj(rows:TelemetryRow[],track:Vec2[],totalDist:number,maxOffset:number):Vec2[]{
  if(!track.length||!rows.length)return [];
  const n=track.length;
  const stride=Math.max(4,Math.ceil(rows.length/MAX_SEG));   // cap point count
  const sampled=rows.filter((_,i)=>i%stride===0);
  const steers=smoothSignal(sampled.map(r=>Math.max(-1,Math.min(1,(r.steerAngle??0)/220))),9);
  const raw=sampled.map((r,i)=>{
    const frac=Math.max(0,Math.min(1,(r.lapDist??0)/Math.max(totalDist,1)));
    const idx=Math.min(Math.round(frac*n),n-1);
    const [nx,ny]=trackNormal(track,idx);
    const off=-steers[i]*maxOffset;
    return {x:track[idx].x+nx*off,y:track[idx].y+ny*off};
  });
  return smoothPath(raw,4);
}

type VB={x:number;y:number;w:number;h:number};

interface LiveTrackMapProps{
  trackId:string;trackName?:string;trackKnown?:boolean;userRows:TelemetryRow[];refRows?:TelemetryRow[];
  cursorProgress?:number|null;segmentAnalyses?:SegmentAnalysis[];delta?:DeltaResult;
  onCornerClick?:(segmentId:string)=>void;selectedSegmentId?:string|null;className?:string;
  /** Keyboard / pointer navigation along the lap (lap fraction), shared with the charts. */
  onCursorChange?:(f:number|null)=>void;
  /** Visible chart range; highlighted on the map when zoomed. */
  view?:{start:number;end:number};
}

export function LiveTrackMap({
  trackId,trackName,trackKnown=true,userRows,refRows,cursorProgress,segmentAnalyses,delta,
  onCornerClick,selectedSegmentId,className,onCursorChange,view,
}:LiveTrackMapProps){
  const copy = useCopy();
  // Track shape: derived from THIS lap's telemetry (works for any track/sim,
  // no F1 silhouette). Falls back to stored geometry only if the lap lacks the
  // channels needed to reconstruct the path.
  // Shape priority: official traced silhouette (accurate, known ACC tracks) →
  // this lap's derived path → stored hand-built geometry. Official paths replace
  // the unreliable telemetry derivation for known circuits.
  // Never draw an official outline for a track that was not recognised (the id is only a geometry fallback).
  const official=useMemo(()=>trackKnown?getOfficialTrack(trackId):null,[trackId,trackKnown]);
  const officialTrack=useMemo(()=> official ? official.points.map(([x,y])=>({x,y:1-y})) : null,[official]); // flip to y-up
  const useOfficial=!!officialTrack;

  const derived=useMemo(()=>deriveTrackPath(userRows),[userRows]);
  const geomTrack=useMemo(()=>getSmoothedLine(trackId,24)??[],[trackId]);
  const usingDerived=!useOfficial&&!!(derived&&derived.points.length>10);
  const track=useMemo(()=> useOfficial ? officialTrack! : usingDerived ? derived!.points.map(p=>({x:p.x,y:p.y})) : geomTrack,[useOfficial,officialTrack,usingDerived,derived,geomTrack]);
  const circuit=useMemo(()=>(useOfficial||usingDerived)?null:getCircuit(trackId),[useOfficial,usingDerived,trackId]);
  const n=track.length;
  const twNorm=circuit?.trackWidthNorm??0.022;
  const tw=twNorm*W;
  const maxOffset=(useOfficial||usingDerived)?0:twNorm*0.9;

  const totalDist=userRows.at(-1)?.lapDist??0;
  const maxSpd=useMemo(()=>userRows.reduce((m,r)=>Math.max(m,r.speed),1),[userRows]);
  const minSpd=useMemo(()=>userRows.reduce((m,r)=>Math.min(m,r.speed),Infinity),[userRows]);
  const spdT=useCallback((v:number)=>(v-minSpd)/Math.max(1,maxSpd-minSpd),[minSpd,maxSpd]);
  const userX=useMemo(()=>lapFractions(userRows),[userRows]);

  // Speed at each point of the official outline: bin the lap's samples by their
  // in-lap position ((lapDist mod trackLength)/trackLength) so multi-lap files
  // map correctly onto the single outline; empty bins filled circularly.
  const officialSpd=useMemo(()=>{
    if(!useOfficial||!official)return null;
    const L=official.lengthM,N=track.length;
    const sum=new Array(N).fill(0),cnt=new Array(N).fill(0);
    for(const r of userRows){
      const f=((((r.lapDist??0)%L)+L)%L)/L;
      const k=Math.min(N-1,Math.max(0,Math.floor(f*N)));
      sum[k]+=r.speed;cnt[k]++;
    }
    const out=new Array(N).fill(maxSpd*0.6);
    for(let k=0;k<N;k++)if(cnt[k])out[k]=sum[k]/cnt[k];
    for(let k=0;k<N;k++)if(!cnt[k]){
      let a=-1,b=-1;
      for(let s=1;s<N;s++){if(cnt[(k-s+N)%N]){a=(k-s+N)%N;break;}}
      for(let s=1;s<N;s++){if(cnt[(k+s)%N]){b=(k+s)%N;break;}}
      if(a>=0&&b>=0)out[k]=(out[a]+out[b])/2; else if(a>=0)out[k]=out[a]; else if(b>=0)out[k]=out[b];
    }
    return out;
  },[useOfficial,official,track,userRows,maxSpd]);

  // In derived/official mode the outline IS the drawn line → no steering offset.
  const userTraj=useMemo(()=> (useOfficial||usingDerived) ? track : synthTraj(userRows,track,totalDist,maxOffset),[useOfficial,usingDerived,track,userRows,totalDist,maxOffset]);
  const refTraj=useMemo(()=> (!useOfficial&&refRows)?synthTraj(refRows,track,totalDist,twNorm*0.72):[],[useOfficial,refRows,track,totalDist,twNorm]);

  const trackPath=useMemo(()=>mkPath(track,1,true),[track]);
  const miniPath=useMemo(()=>mkPath(track,2,true),[track]);

  const trajSegs=useMemo(()=>{
    if(!userTraj.length||!userRows.length)return [];
    if(useOfficial&&officialSpd){
      // colour the closed outline by speed-at-position (incl. closing segment)
      return userTraj.map((pt,i)=>{
        const nxt=userTraj[(i+1)%userTraj.length];
        const [x1,y1]=sv(pt),[x2,y2]=sv(nxt);
        return {x1,y1,x2,y2,c:spdClr(spdT(officialSpd[i])),t:spdT(officialSpd[i]),f:i/userTraj.length};
      });
    }
    return userTraj.slice(0,-1).map((pt,i)=>{
      const frac=i/userTraj.length;
      const row=usingDerived ? userRows[Math.min(Math.round(frac*userRows.length),userRows.length-1)] : rowAtFrac(userRows,userX,frac)!;
      const [x1,y1]=sv(pt),[x2,y2]=sv(userTraj[i+1]);
      return {x1,y1,x2,y2,c:spdClr(spdT(row.speed)),t:spdT(row.speed),f:frac};
    });
  },[userTraj,userRows,useOfficial,officialSpd,spdT,usingDerived,userX]);

  // Speed line as runs of consecutive segments sharing one of 32 colour steps (far fewer DOM nodes,
  // visually identical at map scale; the legend reports the exact km/h range).
  const speedRuns=useMemo(()=>{
    const runs:{d:string;c:string}[]=[];let cur:{d:string;c:string}|null=null;let lastX=NaN,lastY=NaN;
    for(const sg of trajSegs){
      const t=Math.round(sg.t*31)/31;const c=spdClr(t);
      if(!cur||cur.c!==c||sg.x1!==lastX||sg.y1!==lastY){cur={d:`M${sg.x1.toFixed(1)} ${sg.y1.toFixed(1)}`,c};runs.push(cur);}
      cur.d+=`L${sg.x2.toFixed(1)} ${sg.y2.toFixed(1)}`;lastX=sg.x2;lastY=sg.y2;
    }
    return runs;
  },[trajSegs]);
  const deltaMaxAbs=useMemo(()=>(delta?.cumulativeDeltaS??[]).reduce((m,v)=>Math.max(m,Math.abs(v)),0),[delta]);
  const gapRibbon=useMemo(()=>{
    if(!userTraj.length||!refTraj.length)return [];
    const minLen=Math.min(userTraj.length,refTraj.length);
    const CHUNK=10;const result:{path:string;color:string}[]=[];
    for(let start=0;start<minLen-CHUNK;start+=CHUNK){
      const end=Math.min(start+CHUNK+1,minLen);
      const fwd=userTraj.slice(start,end).map(p=>sv(p));
      const rev=refTraj.slice(start,end).reverse().map(p=>sv(p));
      const pts=[...fwd,...rev];if(pts.length<3)continue;
      const d=`M ${pts.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join(" L ")} Z`;
      const midIdx=Math.round(((start+end)/2/minLen)*((delta?.cumulativeDeltaS.length??1)));
      const ds=delta?.cumulativeDeltaS[Math.min(midIdx,(delta?.cumulativeDeltaS.length??1)-1)]??0;
      result.push({path:d,color:deltaClr(ds,deltaMaxAbs)});
    }
    return result;
  },[userTraj,refTraj,delta,deltaMaxAbs]);

  // ViewBox — full track always (no zoom)
  const vb=useMemo<VB>(()=>{
    if(!track.length)return {x:0,y:0,w:W,h:H};
    const xs=track.map(p=>p.x*W),ys=track.map(p=>(1-p.y)*H);
    return {x:Math.min(...xs)-PAD,y:Math.min(...ys)-PAD,
      w:Math.max(...xs)-Math.min(...xs)+PAD*2,h:Math.max(...ys)-Math.min(...ys)+PAD*2};
  },[track]);

  // Corner markers: from this lap's detected corners in derived mode, else from
  // stored circuit geometry. Unified shape so the label rendering is identical.
  const cornerMarkers=useMemo(()=>{
    if(useOfficial&&official){
      const L=official.lengthM;
      return (segmentAnalyses??[]).filter(sa=>sa.segment.type==="corner").map(sa=>({
        id:sa.segment.id, label:sa.segment.label, type:"medium",
        lapFrac:(((((sa.segment.startDist+sa.segment.endDist)/2)%L)+L)%L)/L,
        segId:sa.segment.id as string|undefined,
      }));
    }
    // Unrecognised track: use corners detected in this lap, never another circuit's names.
    if(usingDerived||!trackKnown){
      return (segmentAnalyses??[]).filter(sa=>sa.segment.type==="corner").map(sa=>({
        id:sa.segment.id, label:sa.segment.label, type:"medium",
        lapFrac:((sa.segment.startDist+sa.segment.endDist)/2)/(totalDist||1),
        segId:sa.segment.id as string|undefined,
      }));
    }
    return (circuit?.corners??[]).map(c=>({
      id:c.id, label:c.label, type:c.type as string, lapFrac:c.lapFrac, segId:undefined as string|undefined,
    }));
  },[useOfficial,official,usingDerived,segmentAnalyses,circuit,totalDist,trackKnown]);

  const ID=`ltm-${trackId}`;

  // ── rAF-throttled cursor: coalesce rapid mousemove into one update/frame ──
  // Labels are sized in real CSS pixels: viewBox units per pixel for the rendered box (xMidYMid meet).
  const boxRef=useRef<HTMLDivElement>(null);
  const [box,setBox]=useState<{w:number;h:number}|null>(null);
  useEffect(()=>{
    const el=boxRef.current;if(!el)return;
    const upd=()=>{const r=el.getBoundingClientRect();if(r.width>0&&r.height>0)setBox(b=>b&&Math.abs(b.w-r.width)<2&&Math.abs(b.h-r.height)<2?b:{w:r.width,h:r.height});};
    upd();if(typeof ResizeObserver==="undefined")return;
    const ro=new ResizeObserver(upd);ro.observe(el);return()=>ro.disconnect();
  },[]);
  const upx=box?1/Math.min(box.w/vb.w,box.h/vb.h):1.6;
  const [dispCursor,setDispCursor]=useState<number|null>(cursorProgress??null);
  const cursorRaf=useRef<number>(0);
  useEffect(()=>{
    cancelAnimationFrame(cursorRaf.current);
    cursorRaf.current=requestAnimationFrame(()=>setDispCursor(cursorProgress??null));
    return ()=>cancelAnimationFrame(cursorRaf.current);
  },[cursorProgress]);

  // Cursor / car data — depends on throttled dispCursor only
  const cursorData=useMemo(()=>{
    if(dispCursor==null||!n)return null;
    const idx=Math.min(Math.round(dispCursor*n),n-1);
    const [nx,ny]=trackNormal(track,idx);
    const row=rowAtFrac(userRows,userX,dispCursor);
    const steer=Math.max(-1,Math.min(1,(row?.steerAngle??0)/220));
    const carPt={x:track[idx].x+nx*(-steer*maxOffset),y:track[idx].y+ny*(-steer*maxOffset)};
    const nxt=track[(idx+3)%n];
    const dx=nxt.x-track[idx].x,dy=nxt.y-track[idx].y,len=Math.sqrt(dx*dx+dy*dy)||1;
    const headAngle=Math.atan2(-(dy/len),dx/len)*180/Math.PI;
    return {pt:carPt,idx,headAngle,speed:row?.speed??0,throttle:row?.throttle??0,
      brake:row?.brake??0,gear:row?.gear??1,latG:row?.lateralG??0,spdFrac:spdT(row?.speed??minSpd)};
  },[dispCursor,track,userRows,n,maxOffset,userX,spdT,minSpd]);

  // Trail
  const [trail,setTrail]=useState<{p:Vec2,c:string}[]>([]);
  useEffect(()=>{if(!cursorData){setTrail([]);return;}
    setTrail(prev=>[...prev,{p:cursorData.pt,c:spdClr(cursorData.spdFrac)}].slice(-16));},[cursorData]);

  // ── STATIC LAYER — memoized, independent of cursor ───────────────────────────
  // Re-renders only when track/trajectory/selection/geometry changes, NOT on scrub.
  const staticLayer=useMemo(()=>{
    if(!track.length)return null;
    return (
      <g>
        {/* Background */}
        <rect width={W} height={H} fill={`url(#${ID}-bg)`}/>
        {/* Grass */}
        <path d={trackPath} fill="none" stroke="#0e0e12" strokeWidth={tw*3.5} strokeLinejoin="round" strokeLinecap="round"/>
        {/* Shadow */}
        <path d={trackPath} fill="none" stroke="rgba(0,0,0,0.8)" strokeWidth={tw+18} strokeLinejoin="round" strokeLinecap="round"/>
        {/* Kerbs at brake zones */}
        {circuit?.corners?.filter(c=>c.brakeZone).map((corner,ci)=>{
          const cIdx=Math.round(corner.lapFrac*n),span=Math.round(0.04*n),kw=twNorm*0.72;
          return ([1,-1] as const).map((side,si)=>{
            const pts:string[]=[];
            for(let k=cIdx-span;k<=cIdx+span;k++){const idx=((k%n)+n)%n;const pt=track[idx];
              const [nx,ny]=trackNormal(track,idx);const [sx,sy]=sxy(pt.x+nx*kw*side,pt.y+ny*kw*side);
              pts.push(`${k===cIdx-span?"M":"L"} ${sx.toFixed(1)} ${sy.toFixed(1)}`);}
            return (<g key={`k${ci}${si}`}>
              <path d={pts.join(" ")} fill="none" stroke="#b91c1c" strokeWidth={5} strokeLinecap="round" strokeDasharray="9,9" opacity="0.35"/>
              <path d={pts.join(" ")} fill="none" stroke="#ffffff" strokeWidth={3.3} strokeLinecap="round" strokeDasharray="9,9" strokeDashoffset="9" opacity="0.15"/>
            </g>);});
        })}
        {/* Edge / asphalt / rubber */}
        <path d={trackPath} fill="none" stroke="#252535" strokeWidth={tw+5} strokeLinejoin="round" strokeLinecap="round"/>
        <path d={trackPath} fill="none" stroke="#17171f" strokeWidth={tw} strokeLinejoin="round" strokeLinecap="round"/>
        <path d={trackPath} fill="none" stroke="#0f0f16" strokeWidth={tw*0.28} strokeLinejoin="round" strokeLinecap="round" opacity="0.7"/>

        {/* Gap ribbon */}
        {gapRibbon.map((seg,i)=>(<path key={`gr${i}`} d={seg.path} fill={seg.color} stroke="none"/>))}

        {/* Ref line */}
        {refTraj.length>0&&(<>
          <path d={mkPath(refTraj,1)} fill="none" stroke="#a9a9b2" strokeWidth={2} opacity="0.7" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="7,4.5"/>
        </>)}

        {/* User line (glow + main) */}
        {speedRuns.map((r,i)=>(<path key={`ul${i}`} d={r.d} stroke={r.c} fill="none" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" opacity="0.95"/>))}

        {/* Start/finish (skip for official outlines — outline start ≠ real S/F) */}
        {!useOfficial&&track.length>2&&(()=>{
          const [x0,y0]=sv(track[0]),[x1,y1]=sv(track[1]);
          const dx=x1-x0,dy=y1-y0,len=Math.sqrt(dx*dx+dy*dy)||1,ext=tw*0.58;
          const px=-dy/len*ext,py=dx/len*ext;
          return (<g>
            <line x1={x0-px} y1={y0-py} x2={x0+px} y2={y0+py} stroke="#fff" strokeWidth={2.2} opacity="0.45" strokeDasharray="3.5,3"/>
            <text x={x0-px-6*upx} y={y0-py+4*upx} textAnchor="end" fill="#d4d4d8" fontSize={10*upx} fontFamily="var(--font-mono), monospace" fontWeight="600" letterSpacing="0.04em" stroke="#09090b" strokeWidth={3*upx} paintOrder="stroke">{copy("ui.507")}</text>
          </g>);})()}

        {/* Sector markers */}
        {circuit?.sectorMarkers?.slice(1).map(sm=>{
          const idx=Math.round(sm.lapFrac*n)%n,pt=track[idx];if(!pt)return null;
          const [sx,sy]=sv(pt),[nx2,ny2]=sv(track[(idx+1)%n]);
          const ang=Math.atan2(ny2-sy,nx2-sx)+Math.PI/2,ext=tw*0.62;
          return (<g key={`sm${sm.sectorIdx}`}>
            <line x1={sx+Math.cos(ang)*ext} y1={sy+Math.sin(ang)*ext} x2={sx-Math.cos(ang)*ext} y2={sy-Math.sin(ang)*ext} stroke="#d4d4d8" strokeWidth={2} opacity="0.55" strokeDasharray="3,2"/>
            <circle cx={sx+Math.cos(ang)*(ext+12*upx)} cy={sy+Math.sin(ang)*(ext+12*upx)} r={10*upx} fill="rgba(9,9,11,0.9)" stroke="rgba(212,212,216,0.5)" strokeWidth={upx}/>
            <text x={sx+Math.cos(ang)*(ext+12*upx)} y={sy+Math.sin(ang)*(ext+12*upx)+3.5*upx} textAnchor="middle" fill="#d4d4d8" fontSize={9.5*upx} fontFamily="var(--font-mono), monospace" fontWeight="700">{copy("ui.209")}{copy(sm.sectorIdx+1)}</text>
          </g>);})}

        {/* Corner labels (clickable). Highlight on SELECTION only (cursor highlight
            dropped for perf — car already shows cursor position). */}
        {cornerMarkers.map(cm=>{
          const idx=Math.round(cm.lapFrac*n)%n,pt=track[idx];if(!pt)return null;
          const [lx,ly]=sv(pt);
          const seg=cm.segId
            ? segmentAnalyses?.find(sa=>sa.segment.id===cm.segId)
            : segmentAnalyses?.find(sa=>Math.abs((sa.segment.startDist+sa.segment.endDist)/2/totalDist-cm.lapFrac)<0.08);
          const isSelected=!!seg&&selectedSegmentId===seg.segment.id;
          const col=isSelected?"#a3e635":(CORNER_CLR[cm.type]??"#a9a9b2");
          const r=(isSelected?7:5)*upx,fSize=(isSelected?12:11)*upx;
          const deltaS=seg&&seg.refSegment?(seg.deltaMs/1000):null;
          const [cx2,cy2]=[vb.x+vb.w/2,vb.y+vb.h/2];
          const ddx=lx-cx2,ddy=ly-cy2,ddl=Math.sqrt(ddx*ddx+ddy*ddy)||1;
          const [ox0,oy0]=[ddx/ddl*18*upx,ddy/ddl*18*upx];
          // Keep the label (and the selected corner's delta badge) inside the visible box.
          const mx=34*upx,my=14*upx;
          const ox=Math.min(vb.x+vb.w-mx,Math.max(vb.x+mx,lx+ox0))-lx, oy=Math.min(vb.y+vb.h-my*2.4,Math.max(vb.y+my,ly+oy0))-ly;
          return (<g key={cm.id}
            filter={isSelected?`url(#${ID}-sm)`:undefined}
            style={{cursor:onCornerClick&&seg?"pointer":"default"}}
            onClick={()=>{if(onCornerClick&&seg)onCornerClick(seg.segment.id);}}>
            <circle cx={lx} cy={ly} r={16*upx} fill="transparent" pointerEvents="all"/>
            <circle cx={lx} cy={ly} r={r} fill={isSelected?`${col}33`:"#09090b"} stroke={col} strokeWidth={(isSelected?1.75:1.25)*upx} opacity={isSelected?1:0.85}/>
            <text x={lx+ox} y={ly+oy+fSize*0.36} textAnchor="middle" fill={isSelected?"#fafafa":"#d4d4d8"} fontSize={fSize} fontFamily="var(--font-mono), monospace" fontWeight={isSelected?700:600} stroke="#09090b" strokeWidth={3.5*upx} strokeLinejoin="round" paintOrder="stroke">{cm.label.match(/\d+/)?`${copy("ds.map.turnShort")}${cm.label.match(/\d+/)![0]}`:copy(cm.label)}<title>{copy(cm.label)}</title></text>
            {deltaS!==null&&isSelected&&(<>
              <rect x={lx+ox-30*upx} y={ly+oy+fSize*0.75} width={60*upx} height={16*upx} rx={3*upx} fill="rgba(9,9,11,0.94)" stroke={deltaS>0?"rgba(248,113,113,0.5)":"rgba(45,212,191,0.5)"} strokeWidth={upx}/>
              <text x={lx+ox} y={ly+oy+fSize*0.75+11.5*upx} textAnchor="middle" fill={deltaS>0?"#f87171":"#2dd4bf"} fontSize={10.5*upx} fontFamily="var(--font-mono), monospace" fontWeight="700">{copy(deltaS>0?"+":"")}{copy(deltaS.toFixed(3))}{copy("ui.048")}</text>
            </>)}
          </g>);})}
      </g>
    );
  },[track,trackPath,speedRuns,refTraj,gapRibbon,circuit,cornerMarkers,vb,selectedSegmentId,segmentAnalyses,totalDist,n,tw,twNorm,ID,onCornerClick,useOfficial,upx]);

  const zoomedRange=view&&view.end-view.start<0.999?view:null;
  const rangeStart=zoomedRange?.start, rangeEnd=zoomedRange?.end;
  const dimPath=useMemo(()=>{
    if(rangeStart===undefined||rangeEnd===undefined)return "";
    let d="",lx=NaN,ly=NaN;
    for(const sg of trajSegs){
      if(sg.f>=rangeStart&&sg.f<=rangeEnd)continue;
      if(sg.x1!==lx||sg.y1!==ly)d+=`M${sg.x1.toFixed(1)} ${sg.y1.toFixed(1)}`;
      d+=`L${sg.x2.toFixed(1)} ${sg.y2.toFixed(1)}`;lx=sg.x2;ly=sg.y2;
    }
    return d;
  },[trajSegs,rangeStart,rangeEnd]);
  const corners=useMemo(()=>[...cornerMarkers].sort((a,b)=>a.lapFrac-b.lapFrac),[cornerMarkers]);
  const cornerAt=(f:number)=>corners.reduce<typeof corners[number]|null>((best,c)=>!best||Math.abs(c.lapFrac-f)<Math.abs(best.lapFrac-f)?c:best,null);
  const onMapKey=(e:React.KeyboardEvent<HTMLDivElement>)=>{
    if(!onCursorChange)return;
    const cur=cursorProgress??0, step=e.shiftKey?0.05:0.005;
    const segOf=(cm:typeof corners[number])=>cm.segId?cm.segId:segmentAnalyses?.find(sa=>Math.abs((sa.segment.startDist+sa.segment.endDist)/2/(totalDist||1)-cm.lapFrac)<0.08)?.segment.id;
    let handled=true;
    if(e.key==="ArrowRight")onCursorChange(Math.min(1,cur+step));
    else if(e.key==="ArrowLeft")onCursorChange(Math.max(0,cur-step));
    else if(e.key==="Home")onCursorChange(0);
    else if(e.key==="End")onCursorChange(1);
    else if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      if(!corners.length){handled=false;}
      else{
        const next=e.key==="ArrowDown"?corners.find(c=>c.lapFrac>cur+1e-4)??corners[0]:[...corners].reverse().find(c=>c.lapFrac<cur-1e-4)??corners[corners.length-1];
        onCursorChange(next.lapFrac);
      }
    }
    else if(e.key==="Enter"){const c=cursorProgress!=null?cornerAt(cursorProgress):null;const sid=c?segOf(c):undefined;if(sid&&onCornerClick)onCornerClick(sid);else handled=false;}
    else if(e.key==="Escape")onCursorChange(null);
    else handled=false;
    if(handled)e.preventDefault();
  };
  // Same source as the charts and HUD: interpolated between recorded samples by lap distance.
  const at=(k:"speed"|"throttle"|"brake")=>cursorProgress!=null?valueAt(userX,userRows.map(r=>r[k]),cursorProgress)?.value??0:0;
  const statusText=cursorData&&cursorProgress!=null?[
    copy("ds.map.pos").replace("{0}",totalDist>0?(totalDist*cursorProgress>=1000?`${(totalDist*cursorProgress/1000).toFixed(2)}${copy(" км")}`:`${Math.round(totalDist*cursorProgress)}${copy(" м")}`):"").replace("{1}",(cursorProgress*100).toFixed(1)),
    `${Math.round(at("speed"))} ${copy("ui.024")}`,
    `${copy("ds.chart.throttle")} ${Math.round(at("throttle"))}%`,
    `${copy("ds.chart.brake")} ${Math.round(at("brake"))}%`,
    (()=>{const c=cornerAt(cursorProgress);return c&&Math.abs(c.lapFrac-cursorProgress)<0.03?copy(c.label):"";})(),
  ].filter(Boolean).join(" · "):"";

  if(!track.length)return null;
  const vbStr=`${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`;
  const miniVbStr=`${vb.x} ${vb.y} ${vb.w} ${vb.h}`;

  // Header and footer are rows in the normal flow, not overlays: the drawing area below the
  // header is sized by what is left, so labels (including the schematic-outline warning)
  // can never sit on top of the track, and the whole outline — top section included — is visible.
  const headerName = useOfficial
    ? (official?.name ?? copy(trackName ?? "Трасса"))
    : usingDerived || !trackKnown ? copy(trackName ?? "Трасса")
    : copy(circuit?.name ?? trackName ?? trackId.toUpperCase());
  return (
    <div className={cn("relative flex flex-col overflow-hidden bg-zinc-950 select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime-400",className)}
      tabIndex={0} role="group" aria-label={copy("ds.map.kbd")} aria-describedby={`${ID}-status`} onKeyDown={onMapKey}>
      <div data-map-header className="flex shrink-0 items-start justify-between gap-3 px-3 pb-1.5 pt-2.5">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-xs font-medium text-zinc-200">{headerName}</span>
            {useOfficial
              ? <span className="font-mono text-2xs text-zinc-500">{((official?.lengthM??0)/1000).toFixed(2)}{copy(" km")}</span>
              : usingDerived
              ? <span className="font-mono text-2xs text-zinc-500">{(totalDist/1000).toFixed(2)} {copy("ds.map.fromTelemetry")}</span>
              : trackKnown && circuit?.lengthKm ? <span className="font-mono text-2xs text-zinc-500">{circuit.lengthKm}{copy(" km")}</span> : null}
          </p>
          {!trackKnown && (
            <p data-map-warning role="note" className="mt-0.5 text-2xs leading-snug text-amber-300/90 [overflow-wrap:anywhere]">{copy("ds.map.schematic")}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
          <div className="flex items-center gap-1.5">
            <svg width="18" height="4" aria-hidden="true"><line x1="0" y1="2" x2="18" y2="2" stroke="#e4e4e7" strokeWidth="2.5"/></svg>
            <span className="text-2xs text-zinc-400">{copy("ui.510")}</span></div>
          {refTraj.length>0&&(<div className="flex items-center gap-1.5">
            <svg width="18" height="4" aria-hidden="true"><line x1="0" y1="2" x2="18" y2="2" stroke="#a9a9b2" strokeWidth="1.5" strokeDasharray="5,3"/></svg>
            <span className="text-2xs text-zinc-400">{copy("ds.chart.reference")}</span></div>)}
        </div>
      </div>
      <div ref={boxRef} data-map-drawing className="relative min-h-0 flex-1">
      <svg viewBox={vbStr} className="absolute inset-0 h-full w-full" style={{display:"block"}}>
        <defs>
          <filter id={`${ID}-car`} x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="11" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <filter id={`${ID}-glow`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <filter id={`${ID}-sm`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <radialGradient id={`${ID}-bg`} cx="50%" cy="45%" r="75%">
            <stop offset="0%" stopColor="#101013"/><stop offset="100%" stopColor="#09090b"/></radialGradient>
        </defs>

        {/* Memoized static content — reused as same element tree on cursor moves */}
        {copy(staticLayer)}

        {/* Visible chart range: dim the rest of the lap */}
        {zoomedRange&&dimPath&&<path d={dimPath} stroke="#09090b" fill="none" strokeWidth={4} strokeLinecap="round" opacity="0.72"/>}

        {/* Trail (dynamic) */}
        {cursorData&&trail.slice(0,-1).map(({p,c},i)=>{const [tx,ty]=sv(p);
          return <circle key={`tr${i}`} cx={tx} cy={ty} r={1.5+i*0.6} fill={c} opacity={((i+1)/trail.length)*0.5}/>;})}

        {/* Car (dynamic) */}
        {cursorData&&(()=>{
          const [cx,cy]=sv(cursorData.pt);
          const {headAngle,speed,throttle,brake,gear,latG}=cursorData;
          const col=brake>40?"#f87171":throttle>55?"#a3e635":"#facc15";
          const isBraking=brake>15;
          const gNorm=Math.min(1,Math.abs(latG)/3.5),circ=2*Math.PI*34;
          const midX=vb.x+vb.w/2,midY=vb.y+vb.h/2;
          const bx=cx<midX?cx+30:cx-95,by=cy<midY?cy-10:cy-56;
          const bw=65,bh=52,br=5,f1=14,f2=8.5,f3=7.5;
          return (<g>
            <circle cx={cx} cy={cy} r={34} fill="transparent" stroke={col} strokeWidth={0.7} opacity="0.1"/>
            <circle cx={cx} cy={cy} r={34} fill="transparent" stroke={col} strokeWidth={1.4} strokeDasharray={`${circ*gNorm} ${circ}`} strokeDashoffset={circ*0.25} opacity="0.45" strokeLinecap="round" style={{transform:`rotate(${headAngle-90}deg)`,transformOrigin:`${cx}px ${cy}px`}}/>
            <circle cx={cx} cy={cy} r={22} fill={`${col}0e`} stroke={`${col}28`} strokeWidth={1.5} filter={`url(#${ID}-glow)`}/>
            <circle cx={cx} cy={cy} r={14} fill={`${col}1a`} stroke={`${col}55`} strokeWidth={1.5}/>
            <g transform={`rotate(${headAngle},${cx},${cy})`}>
              <rect x={cx-5.5} y={cy-15} width={11} height={24} rx={3.5} fill={col} opacity="0.88"/>
              <rect x={cx-8} y={cy-17.5} width={16} height={3} rx={1.2} fill={col} opacity="0.7"/>
              <rect x={cx-7} y={cy+9} width={14} height={3.5} rx={1.2} fill={col} opacity="0.55"/>
              <ellipse cx={cx} cy={cy-2} rx={3.5} ry={5.5} fill="rgba(0,0,0,0.55)"/>
              {[[-7.5,-10],[4.5,-10],[-7.5,6],[4.5,6]].map(([tx,ty2],i)=>(
                <rect key={i} x={cx+tx} y={cy+ty2} width={4.5} height={6.5} rx={1.2} fill="#222230" stroke="#3a3a50" strokeWidth={0.4}/>))}
              {isBraking&&(<>
                <rect x={cx-6} y={cy+7} width={4} height={2.5} rx={0.8} fill="#ff2222" opacity="0.9" filter={`url(#${ID}-sm)`}/>
                <rect x={cx+2} y={cy+7} width={4} height={2.5} rx={0.8} fill="#ff2222" opacity="0.9" filter={`url(#${ID}-sm)`}/>
              </>)}
            </g>
            <circle cx={cx} cy={cy} r={5.5} fill={col} stroke="#04040c" strokeWidth={2.5} filter={`url(#${ID}-car)`}/>
            <rect x={bx} y={by} width={bw} height={bh} rx={br} fill="rgba(3,3,11,0.96)" stroke={`${col}55`} strokeWidth={0.8}/>
            <text x={bx+bw*0.45} y={by+bh*0.42} textAnchor="middle" fill={col} fontSize={f1} fontFamily="monospace" fontWeight="900">{copy(Math.round(speed))}</text>
            <text x={bx+bw*0.45} y={by+bh*0.60} textAnchor="middle" fill="#2a2a42" fontSize={f3} fontFamily="monospace">{copy("ui.024")}</text>
            <rect x={bx+bw*0.70} y={by+bh*0.08} width={bw*0.26} height={bh*0.30} rx={3.5} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.1)" strokeWidth={0.4}/>
            <text x={bx+bw*0.83} y={by+bh*0.27} textAnchor="middle" fill="#9898b8" fontSize={f2} fontFamily="monospace" fontWeight="900">{copy(gear<0?"R":gear===0?"N":gear)}</text>
            <rect x={bx+4} y={by+bh*0.70} width={bw-8} height={4} rx={1.5} fill="rgba(74,222,128,0.12)"/>
            <rect x={bx+4} y={by+bh*0.70} width={(bw-8)*throttle/100} height={4} rx={1.5} fill="#4ade80"/>
            <rect x={bx+4} y={by+bh*0.86} width={bw-8} height={4} rx={1.5} fill="rgba(248,113,113,0.12)"/>
            <rect x={bx+4} y={by+bh*0.86} width={(bw-8)*brake/100} height={4} rx={1.5} fill="#f87171"/>
          </g>);})()}
      </svg>
      </div>

      {/* Footer row (in flow): legends, mini-map and a fixed one-line position readout */}
      <div data-map-footer className="flex shrink-0 items-end justify-between gap-3 border-t border-zinc-900 px-3 py-1.5">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-2xs text-zinc-400">
            <span className="shrink-0">{copy("ds.map.speed")}</span>
            <span className="font-mono tabular-nums text-zinc-300">{Number.isFinite(minSpd)?Math.round(minSpd):"—"}</span>
            <span aria-hidden="true" className="h-1.5 w-16 rounded-full sm:w-20" style={{background:SPEED_GRADIENT}}/>
            <span className="font-mono tabular-nums text-zinc-300">{Math.round(maxSpd)}</span>
            <span>{copy("ui.024")}</span>
            {zoomedRange&&<span className="text-zinc-500">· {copy("ds.map.inRange")}</span>}
          </div>
          {gapRibbon.length>0&&deltaMaxAbs>0&&(
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-2xs text-zinc-400">
              <span className="shrink-0">{copy("ds.map.delta")}</span>
              <span className="font-mono tabular-nums text-teal-300">−{deltaMaxAbs.toFixed(2)}</span>
              <span aria-hidden="true" className="h-1.5 w-16 rounded-full sm:w-20" style={{background:DELTA_GRADIENT}}/>
              <span className="font-mono tabular-nums text-red-300">+{deltaMaxAbs.toFixed(2)}</span>
              <span>{copy("ui.106")}</span>
            </div>
          )}
          {/* Always one line (hint when idle), so the drawing area never resizes when the cursor moves */}
          <p id={`${ID}-status`} title={statusText||undefined} className={cn("truncate font-mono text-2xs", statusText ? "text-zinc-200" : "text-zinc-500")} aria-live="polite">
            {statusText||copy("ds.map.hint")}
          </p>
        </div>
        <div className="hidden h-10 w-16 shrink-0 sm:block" aria-hidden="true">
          <svg viewBox={miniVbStr} className="h-full w-full opacity-60">
            <path d={miniPath} fill="none" stroke="#333348" strokeWidth={tw*1.2} strokeLinejoin="round" strokeLinecap="round"/>
            <path d={miniPath} fill="none" stroke="#1e1e2a" strokeWidth={tw} strokeLinejoin="round" strokeLinecap="round"/>
            {cursorData&&(()=>{const [mx,my]=sv(cursorData.pt);return <circle cx={mx} cy={my} r={tw*0.9} fill="#a3e635"/>;})()}
          </svg>
        </div>
      </div>
    </div>
  );
}
