// config.js : TOUT l'équilibrage est ici. Couleurs en [r,g,b] de 0 à 1.
(window.FB=window.FB||{}).CFG={
  version:1,saveEvery:10,dayLen:180,offMax:43200,offRate:1,   // hors ligne : jusqu'à 12 h, 100 % du rythme
  pal:{sky:[.6,.86,1],dusk:[.98,.62,.55],grass:[.55,.82,.4],pen:[.7,.89,.52],road:[.62,.62,.66],wood:[.71,.45,.24],cap:[1,.35,.37],stem:[1,.95,.84],gold:[1,.82,.25],roof:[.55,.58,.64],leaf:[.35,.68,.32],dark:[.25,.27,.32]},
  lay:.25,layG:1.35,valG:2.2,plumeBonus:.1,     // œufs/s/dragon, ×par niveau de ponte, ×par niveau de valeur, bonus par plume (prestige, lot suivant)
  nestCap:10,cart:{cap:10,capG:1.5,trip:6,tripG:.9},  // capacité des nids (×2/niveau), charrette : œufs/trajet, secondes/trajet
  tapEggs:1,tapPct:.12,                          // un tap = 1 œuf + 12 % d'une seconde de ponte
  // coût = base × g^niveau (achat groupé : somme géométrique)
  rows:[
   {id:'dragon',name:'Dragon',icon:'🐉',base:3,g:1.02,desc:'Pond des œufs (limité par les nids)'},
   {id:'nest',name:'Nid',icon:'🏠',base:400,g:8,max:14,desc:'Capacité ×2'},
   {id:'lay',name:'Ponte',icon:'🥚',base:300,g:2.415,max:60,desc:'+35 % d’œufs par dragon'},
   {id:'val',name:'Œuf d’or',icon:'🪙',base:250,g:6,max:60,desc:'Valeur de l’œuf ×2,2'},
   {id:'cap',name:'Charrette',icon:'🛒',base:350,g:3.043,max:40,desc:'+50 % de capacité de transport'},
   {id:'spd',name:'Roues',icon:'💨',base:450,g:3.953,max:12,desc:'Trajets 10 % plus rapides'},
   {id:'carts',name:'Attelage',icon:'🚚',base:1200,g:14.7,max:5,desc:'+1 véhicule sur la route'}],
  ms:[{n:10,s:1},{n:25,s:1},{n:50,s:2},{n:100,s:2},{n:250,s:3},{n:500,s:3},{n:1000,s:4},{n:2500,s:5}]  // paliers de dragons → étincelles ✨
};
const C=window.FB.CFG;
