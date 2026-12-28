'use strict';
// Bake with the same collision and patrol rules as the playable map. This
// optional step has no dependency on a browser, npm, or generated files.
const fs=require('node:fs'),path=require('node:path');
const source=['labFloor','district','coast','portSector','testSector','launchSector','layout','navigation']
 .map(name=>fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8')).join('\n');
const {createLayout,createNavigation}=new Function(source+'\nreturn {createLayout,createNavigation}')();

async function bake(full=true){
 const layout=createLayout(full);
 let result;
 const nav=await createNavigation(layout,null,({W,H,count,first,floorInfo,samples,Y,island,local,lane})=>{
   // Repeated columns (same stack of surfaces, links and clearance) are
   // common across the courtyards. Store the component IDs too, so the
   // game doesn't have to flood three times before the first round.
   const visits=new Map();
   for(let i=1;i<=count;i++)visits.set(Y[i],(visits.get(Y[i])||0)+1);
   const dictionary=new Map(),columns=[],runs=[];
   let previous=-1;
   for(let cell=0;cell<W*H;cell++){
     const column=[];
     for(let i=first[cell];i<first[cell+1];i++){
       const flat=visits.get(Y[i])>=500;
       column.push(floorInfo[i],island[i],local[i],lane[i],flat?Y[i]:null);
     }
     const key=column.join(',');
     if(!dictionary.has(key)){
       dictionary.set(key,columns.length);
       columns.push(column);
     }
     const id=dictionary.get(key);
     if(id===previous)runs[runs.length-1]++;
     else{runs.push(id,1);previous=id}
   }
   result={count,columns,runs,samples:samples.join('')};
 });
 nav.patrolMap();
 // A string keeps the repeated arrays out of the startup JavaScript parser.
 const name=full?'coreNavigationData':'compactNavigationData';
 return 'function '+name+'(){return JSON.parse('+JSON.stringify(JSON.stringify(result))+')}\n';
}

if(require.main===module)bake(!process.argv.includes('--compact')).then(js=>process.stdout.write(js)).catch(err=>{
 console.error(err);
 process.exitCode=1;
});
module.exports=bake;
