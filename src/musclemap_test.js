// v2.56: every common exercise name lands on the right main muscle (node musclemap_test.js)
const fs=require('fs'),src=fs.readFileSync(__dirname+'/holo.js','utf8');const a=src.indexOf('const MAP=['),b=src.indexOf('\n];',a)+3;
eval(src.slice(a,b).replace('const MAP','global.MAP'));const mo=n=>{n=n.toLowerCase();for(const [re,m] of MAP)if(re.test(n))return m;return {}};
const main=n=>{const m=mo(n);let k=null,v=0;for(const x in m)if(m[x]>v){v=m[x];k=x}return k};
const T={"Push-up plank":"abs","Decline bench reverse crunch":"abs","Decline sit-up (weighted)":"abs","Hanging knee raise":"abs","Dead bug or Pallof press":"abs","Cable crunch":"abs","Ab wheel rollout":"abs","Plank":"abs","Side plank":"obliques","Pallof press":"obliques","Bird dog":"abs",
 "Barbell bench press":"chest","Push-up":"chest","Incline dumbbell press":"chest","Cable fly":"chest","Pull-up":"lats","Seated cable row":"lats","Lat pulldown":"lats","Face pull":"upperback","Barbell shrug":"traps","Lateral raise":"shoulders","Overhead press":"shoulders",
 "Barbell curl":"biceps","Hammer curl":"biceps","Triceps pushdown":"triceps","Skull crusher":"triceps","Back squat":"quads","Leg press":"quads","Leg extension":"quads","Romanian deadlift":"hamstrings","Leg curl":"hamstrings","Hip thrust":"glutes","Glute bridge":"glutes",
 "Back extension or reverse hyper off a bench":"lowerback","Standing calf raise":"calves","Farmer's walk":"forearms"};
let bad=0;for(const n in T){const g=main(n);if(g!==T[n]){bad++;console.log('FAIL',n,'->',g,'expected',T[n])}}
console.log(`${Object.keys(T).length-bad} passed, ${bad} failed`);process.exit(bad?1:0)
