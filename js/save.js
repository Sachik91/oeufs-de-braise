/* save.js : localStorage, versionné avec migration, export/import en texte. */
(function(){const FB=window.FB,C=FB.CFG,KEY='bk_save';
const fresh=()=>({v:C.version,money:10,total:0,all:0,dragons:1,lv:{nest:0,lay:0,val:0,cap:0,spd:0,carts:0},sparks:0,ms:0,boostT:0,plumes:0,opts:{vol:.7,calm:false,mute:false},t:Date.now()});
function migrate(r){const f=fresh();r.lv=Object.assign(f.lv,r.lv||{});r.opts=Object.assign(f.opts,r.opts||{});r=Object.assign(f,r);/* if(r.v<2){ migration future } */r.v=C.version;return r}
FB.Save={load(){try{const r=JSON.parse(localStorage.getItem(KEY));return r?migrate(r):fresh()}catch(e){return fresh()}},
 save(S){S.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},
 exp(S){return btoa(unescape(encodeURIComponent(JSON.stringify(S))))},
 imp(c){return migrate(JSON.parse(decodeURIComponent(escape(atob(c.trim())))))}};})();
