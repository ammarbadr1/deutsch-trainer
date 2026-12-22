/* answer sounds (Ammar, 2026-12-21, new sounds 2026-12-22): one for a right answer, one for a wrong answer (with a short buzz) and a
   short tune when a step, a unit or a level is finished. Made with WebAudio (no files). Off in Settings («أصوات الإجابة»).
   D.chime(true | false | 'done', {force}). Right and wrong are heard from any exercise without a call: an option or a row that turns
   right/wrong, a verdict box, a fixed answer. A new kind of step that can be finished must call D.chime('done').
   A note: [MIDI pitch, start in s, length in s, loudness, voice] */
(()=>{
  const D=window.DT,S=D.S;
  const AC=window.AudioContext||window.webkitAudioContext;let ac=null,last=0,wait=0;
  const VOICES={
    wood:(a,f,t,d,v,out)=>{part(a,'sine',f,t,d,v,out);part(a,'sine',f*3.93,t,d*.28,v*.32,out);part(a,'sine',f*9.2,t,.03,v*.12,out)},
    bell:(a,f,t,d,v,out)=>{part(a,'sine',f,t,d,v,out);part(a,'sine',f*2.756,t,d*.5,v*.34,out);part(a,'sine',f*5.404,t,d*.22,v*.16,out)},
    /* a plucked string: noise that circulates in a buffer as long as one wave and gets duller (Karplus-Strong) */
    harp:(a,f,t,d,v,out)=>{const sr=a.sampleRate,n=Math.floor(sr*d),N=Math.round(sr/f),b=a.createBuffer(1,n,sr),x=b.getChannelData(0);let p=0;
      for(let i=0;i<N&&i<n;i++){p=.55*p+.45*(Math.random()*2-1);x[i]=p}for(let i=N+1;i<n;i++)x[i]=.4985*(x[i-N]+x[i-N-1]);
      let m=0;for(const y of x)m=Math.max(m,Math.abs(y));for(let i=0;i<n;i++)x[i]*=(1-i/n)/(m||1);
      const s=a.createBufferSource(),g=a.createGain();s.buffer=b;g.gain.value=v*1.1;s.connect(g).connect(out);s.start(t)},
    brass:(a,f,t,d,v,out)=>{const l=a.createBiquadFilter();l.type='lowpass';l.Q.value=1;l.frequency.setValueAtTime(f*1.5,t);l.frequency.linearRampToValueAtTime(f*5,t+.05);l.frequency.exponentialRampToValueAtTime(f*2,t+d);l.connect(out);
      for(const k of[.997,1.003]){const o=a.createOscillator(),g=a.createGain();o.type='sawtooth';o.frequency.value=f*k;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*.42,t+.025);g.gain.setValueAtTime(v*.42,t+d*.6);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(l);o.start(t);o.stop(t+d+.02)}},
  };
  function part(a,type,f,t,d,v,out){const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.02)}
  const seq=(ns,step,d,v,voice,at=0)=>ns.map((n,i)=>[n,at+i*step,d,v,voice]);
  const chord=(ns,at,d,v,voice)=>ns.map((n,i)=>[n,at+i*.012,d,v,voice]);
  const SETS={
    wood:{right:[...seq([79,84],.085,.4,.34,'wood'),[88,.17,.5,.3,'wood']],
      wrong:[[60,0,.3,.42,'wood'],[56,.14,.42,.42,'wood']],
      done:[...seq([72,76,79,84,88],.09,.45,.3,'wood'),...chord([72,79,84,88,91],.52,1.1,.17,'wood'),[96,.68,.9,.12,'bell'],[100,.78,.9,.09,'bell']]},
    bell:{right:[[84,0,.7,.2,'bell'],[91,.1,1,.2,'bell']],
      wrong:[[67,0,.5,.24,'bell'],[63,.16,.75,.22,'bell']],
      done:[...seq([84,88,91,96],.11,.9,.15,'bell'),...chord([79,84,88,91,96],.52,1.9,.1,'bell'),...seq([100,103,108],.09,.8,.05,'bell',.72)]},
    harp:{right:seq([76,81,88],.075,.9,.4,'harp'),
      wrong:[[57,0,.5,.5,'harp'],[53,.15,.7,.5,'harp']],
      done:[...seq([60,64,67,69,72,76,79,81,84,88],.055,1.2,.3,'harp'),...chord([48,60,67,72,76,84],.66,2,.26,'harp')]},
    brass:{right:[[72,0,.12,.3,'brass'],[79,.1,.32,.3,'brass'],[91,.1,.6,.1,'bell']],
      wrong:[[55,0,.16,.36,'brass'],[51,.17,.42,.34,'brass']],
      done:[...seq([67,72,76],.12,.14,.26,'brass'),...chord([64,72,79],.38,.24,.19,'brass'),...chord([65,74,81],.64,.2,.18,'brass'),...chord([60,67,76,84],.86,1.2,.17,'brass'),...seq([96,100,103],.08,.9,.07,'bell',.9)]},
  };
  const midi=n=>440*2**((n-69)/12);
  /* a little room, so the tones do not sound dry */
  function room(a){const n=Math.floor(a.sampleRate*.9),b=a.createBuffer(2,n,a.sampleRate);for(let c=0;c<2;c++){const x=b.getChannelData(c);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*(1-i/n)**3.2}const k=a.createConvolver();k.buffer=b;return k}
  function play(a,kind,at){
    if(!a._bus){const m=a.createGain(),w=a.createGain(),c=a.createDynamicsCompressor(),r=room(a);w.gain.value=.22;m.connect(c);m.connect(r);r.connect(w).connect(c);c.connect(a.destination);a._bus=m}
    for(const[n,s,d,v,voice]of SET[kind])VOICES[voice](a,midi(n),at+s,d,v,a._bus);
  }
  const SET=SETS.wood;
  const start=(kind,gap)=>{try{ac=ac||new AC();if(ac.state==='suspended')ac.resume();
    const t=Math.max(ac.currentTime+.01,last+gap);last=t;play(ac,kind,t)}catch{}};
  D.chime=(kind,{force=false}={})=>{
    if(!force&&S.prefs.sounds===false)return;if(!AC)return;
    /* the last answer often finishes the step as well: its own sound comes first, then the tune, and only one tune */
    if(kind==='done'){clearTimeout(wait);wait=setTimeout(()=>start('done',.5),90);return}
    start(kind?'right':'wrong',0);
    if(!kind&&navigator.vibrate)try{navigator.vibrate(60)}catch{}
  };
  /* collect what changed in one moment: a wrong anywhere wins (a wrong choice also lights the right option) */
  let ok=0,no=0,t=0;
  const flush=()=>{t=0;if(no)D.chime(false);else if(ok)D.chime(true);ok=no=0};
  const mark=r=>{r?ok++:no++;if(!t)t=setTimeout(flush,40)};
  const RIGHT=/(^|\s)(right|good)(\s|$)/,WRONG=/(^|\s)(wrong|shake)(\s|$)/;
  new MutationObserver(ms=>{for(const m of ms){const el=m.target;
    if(m.type==='attributes'){if(!el.isConnected||el.closest('[hidden]'))continue;const was=m.oldValue||'',now=el.className;if(typeof now!=='string')continue;
      if(WRONG.test(now)&&!WRONG.test(was))mark(false);
      else if(RIGHT.test(now)&&!RIGHT.test(was)&&!/fixme/.test(now))mark(true)}
    else for(const n of m.addedNodes){if(n.nodeType!==1)continue;const v=n.matches('.verdict')?n:n.querySelector&&n.querySelector(':scope > .verdict');
      if(v)mark(v.classList.contains('ok'))}}})
  .observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class'],attributeOldValue:true});
})();
