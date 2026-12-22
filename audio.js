/* audio.js : sons synthétisés (Web Audio). Le contexte démarre après la première interaction (restriction iOS). */
(function(){const FB=window.FB;let ac=null,vol=.7,mute=false;
const Au=FB.Au={set(v,m){vol=v;mute=m},
 unlock(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(ac&&ac.state!=='running')ac.resume()},
 tone(f,d,type,v,f2){if(!ac||mute||vol<=0)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;
  o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  a.gain.setValueAtTime((v||.2)*vol,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a);a.connect(ac.destination);o.start(t);o.stop(t+d)},
 pop(c){const k=Math.pow(2,Math.min(c,12)/12);Au.tone(220*k,.16,'sine',.3,520*k)},   // « pop » dont la hauteur monte avec le combo
 tick(p){Au.tone(120+p*180,.05,'triangle',.08)},
 get(c){Au.tone(600*Math.pow(2,Math.min(c,12)/12),.07,'square',.06)},
 sell(){[0,4,7,12].forEach((k,i)=>setTimeout(()=>Au.tone(440*Math.pow(2,k/12),.12,'triangle',.15),i*70))},
 buy(){Au.tone(520,.1,'triangle',.2);setTimeout(()=>Au.tone(780,.15,'triangle',.2),90)},
 fan(){[0,4,7,12,16].forEach((k,i)=>setTimeout(()=>Au.tone(523*Math.pow(2,k/12),.25,'triangle',.18),i*110))},
 buzz(ms){try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}};})();   // haptique : repli silencieux
