const fs=require('fs'),path=require('path'),cp=require('child_process'),Module=require('module'),assert=require('assert/strict');
const root=cp.execFileSync('git',['rev-parse','--show-toplevel'],{cwd:__dirname,encoding:'utf8'}).trim(),out=process.env.GATHR_RENDER_OUT||__dirname,sourceFile=path.join(root,'app/(tabs)/map.tsx');
const React=require('react'),RNW=require('react-native-web'),babel=require('@babel/core'),traverse=require('@babel/traverse').default;
const {renderToStaticMarkup}=require('react-dom/server'),h=React.createElement;
global.__DEV__=false;
const originalLoad=Module._load,originalJS=require.extensions['.js'];
let imageFixture='';
const FixtureImage=React.forwardRef((props,ref)=>h(RNW.Image,{...props,ref,source:props.source?.uri?.startsWith('https://fixture.invalid')?{uri:imageFixture}:props.source}));
const animatedImage=RNW.Animated.createAnimatedComponent(FixtureImage);
const svg=tag=>props=>{const{children,rotation,origin,...rest}=props;if(rotation!==undefined)rest.transform=`rotate(${rotation} ${String(origin).replace(',',' ')})`;if(rest.style)rest.style=RNW.StyleSheet.flatten(rest.style);return h(tag,rest,children);};
Module._load=function(id,parent,...args){
 if(id==='react-native')return {...RNW,Platform:{...RNW.Platform,OS:'ios'},Image:FixtureImage,Animated:{...RNW.Animated,Image:animatedImage}};
 if(id==='expo-font')return {isLoaded:()=>true,loadAsync:async()=>{}};
 if(id==='react-native-svg')return{__esModule:true,default:svg('svg'),Circle:svg('circle'),Line:svg('line'),SvgXml:({xml})=>h('g',{dangerouslySetInnerHTML:{__html:xml}})};
 if(id.includes('store/clusterInteractionStore'))return{useClusterInteractionStore:select=>select({interactions:new Map()})};
 return originalLoad.call(this,id,parent,...args);
};
const compile=(mod,filename,ts)=>mod._compile(babel.transformSync(fs.readFileSync(filename,'utf8'),{filename,babelrc:false,configFile:false,
 presets:ts?[['@babel/preset-typescript',{allExtensions:true,isTSX:filename.endsWith('.tsx')}]]:[],
 plugins:[['@babel/plugin-transform-react-jsx',{runtime:'classic'}],'@babel/plugin-transform-modules-commonjs']}).code,filename);
require.extensions['.ts']=require.extensions['.tsx']=(mod,file)=>compile(mod,file,true);
require.extensions['.js']=(mod,file)=>file.includes(path.join('@expo','vector-icons'))?compile(mod,file,false):originalJS(mod,file);
require.extensions['.ttf']=mod=>{mod.exports='fixture-font';};
const MaterialIcons=require('@expo/vector-icons/MaterialIcons').default,Ionicons=require('@expo/vector-icons/Ionicons').default;
const FriendCheckInBadge=require(path.join(root,'components/social/FriendCheckInBadge.tsx')).default;
const env={React,...React,...RNW,Platform:{...RNW.Platform,OS:'ios'},MaterialIcons,Ionicons,FriendCheckInBadge,
 Image:FixtureImage,Animated:{...RNW.Animated,Image:animatedImage},
 getUserInterestsSync:()=>[],getAndroidClusterCategoryItems:cluster=>cluster.fixtureCategories,
 getUniqueVenueCount:venues=>venues.length,useMapTabAnimationStopper:()=>{},useReduceMotion:()=>true,
 CategoryCarousel:()=>null,CITY_EVENT_UI_ENABLED:true};
function components(source){
 const ast=babel.parseSync(source,{filename:'map.tsx',babelrc:false,configFile:false,parserOpts:{plugins:['typescript','jsx']}});
 let bindings;traverse(ast,{Program(p){bindings=p.scope.bindings;p.stop();}});
 const included=new Set(),chunks=[],styleKeys=new Set();
 function include(name){
  if(included.has(name)||name in env||name==='styles')return;included.add(name);
  const binding=bindings[name];if(!binding||binding.path.isImportSpecifier()||binding.path.isImportDefaultSpecifier())return;
  const p=binding.path;
  p.traverse({ReferencedIdentifier(q){const b=q.scope.getBinding(q.node.name);if(b?.scope.path.isProgram()&&q.node.name!==name)include(q.node.name);},
    MemberExpression(q){if(q.node.object.name==='styles'&&!q.node.computed)styleKeys.add(q.node.property.name);}});
  let code=source.slice(p.node.start,p.node.end);
  if(p.isVariableDeclarator())code='const '+code+';';
  // Freeze the same production image-fade and new-content animations in their visible states.
  if(name==='VenueLens')code=code.replace('const imageOpacity = useRef(new Animated.Value(0)).current','const imageOpacity = useRef(new Animated.Value(1)).current');
  if(name==='IndicatorDot')code=code.replace('const fadeOpacity = useRef(new Animated.Value(0)).current','const fadeOpacity = useRef(new Animated.Value(1)).current');
  chunks.push(code);
 }
 include('TreeMarker');
 const stylesNode=bindings.styles.path.node.init.arguments[0];
 const styleSource='{'+stylesNode.properties.filter(p=>styleKeys.has(p.key.name)).map(p=>source.slice(p.start,p.end)).join(',')+'}';
 const code=chunks.join('\n')+'\nconst styles=StyleSheet.create('+styleSource+');return {TreeMarker,VenueLens,styles};';
 const js=babel.transformSync(code,{filename:'marker.tsx',babelrc:false,configFile:false,parserOpts:{allowReturnOutsideFunction:true},
  presets:[['@babel/preset-typescript',{allExtensions:true,isTSX:true}]],plugins:[['@babel/plugin-transform-react-jsx',{runtime:'classic'}]]}).code;
 return Function(...Object.keys(env),js)(...Object.values(env));
}
const current=components(fs.readFileSync(sourceFile,'utf8'));
const Measurement=require(path.join(root,'components/map/PuckMarkerMeasurement.tsx')).PuckMarkerMeasurement;
const HybridMarker=require(path.join(root,'components/map/HybridClusterMarker.tsx')).default;
const renderer=require('react-test-renderer');global.IS_REACT_ACT_ENVIRONMENT=true;
const fixture={id:'fixture',timeStatus:'today',interestLevel:'high',eventCount:19,specialCount:5,
 isBroadcasting:false,hasNewContent:false,containsCityLevelEvent:false,friendEventCount:0,
 fixtureCategories:[{category:'Live Music',count:12,iconImage:'category-music',isUserInterest:true},{category:'Gatherings & Parties',count:7,iconImage:'category-social',isUserInterest:false}],
 venues:Array.from({length:3},(_,i)=>({locationKey:'venue-'+i,venue:'Fixture Hall',venueId:'venue-'+i,longitude:200,latitude:350,
 events:Array.from({length:8},(_,e)=>({id:`${i}-${e}`,type:e<6?'event':'special',category:e<6?'Live Music':'Food',profileUrl:'https://fixture.invalid/logo.png'}))}))};
imageFixture='data:image/png;base64,'+fs.readFileSync(path.join(root,'assets/images/icon.png')).toString('base64');
const marker=()=>h(HybridMarker,{cluster:fixture,isSelected:false,isProcessing:false,isReady:true,isActive:false,reduceMotionEnabled:true,snapshotMode:true,categoryIcon:c=>c==='Food'?'restaurant':'music-note'});
const renderMarker=compact=>renderToStaticMarkup(h(Measurement,{id:fixture.id,compact,countLabel:'24',dockX:0,dockY:0,record:()=>{}},marker()));
const fonts=['MaterialIcons','Ionicons'].map(name=>`@font-face{font-family:${name==='Ionicons'?'ionicons':'material'};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(root,'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/'+name+'.ttf')).toString('base64')})}`).join('');
const doc=body=>`<!doctype html><meta charset="utf-8"><style>${fonts}${RNW.StyleSheet.getSheet().textContent}body{margin:0;font-family:Arial;color:#19374a;background:#f0f3f5;padding:20px}h1{font-size:21px}p{font-size:12px;line-height:1.5}.grid{display:grid;grid-template-columns:repeat(2,390px);gap:14px}.card{background:white;padding:12px;border-radius:12px}.surface{position:relative;height:400px;background:#dae9d8;overflow:hidden;background-image:repeating-linear-gradient(35deg,transparent 0 65px,#fff 65px 72px,transparent 72px 140px)}.marker{position:absolute;transform:translate(-50%,-100%)}.puck{position:absolute;width:22px;height:22px;border:3px solid white;border-radius:50%;background:#2897f2;transform:translate(-50%,-50%);box-shadow:0 0 0 7px #2897f233}.leader{position:absolute;inset:0;pointer-events:none}</style>${body}`;
function hookFor(before){const file=path.join(root,'hooks/useClusterPuckLayout.ts'),mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));const source=before?cp.execFileSync('git',['show','a8514f5:hooks/useClusterPuckLayout.ts'],{cwd:root,encoding:'utf8'}):fs.readFileSync(file,'utf8');mod._compile(babel.transformSync(source,{filename:file,babelrc:false,configFile:false,presets:[['@babel/preset-typescript']],plugins:['@babel/plugin-transform-modules-commonjs']}).code,file);return mod.exports.useClusterPuckLayout;}
async function layoutFor(before,geometry,puckPoint,crowded){let layout,tree;const useLayout=hookFor(before),clusters=[fixture],map={current:{getPointInView:async p=>p,getCoordinateFromView:async p=>p}},snapshot={coordinate:puckPoint,bounds:{left:-12,right:12,top:-12,bottom:12},revision:1};
 const safeViewport=crowded?{left:200+geometry.bounds.left-10,right:200+geometry.bounds.right+10,top:300+geometry.bounds.top-22,bottom:310}:{left:8,right:382,top:8,bottom:392};
 const options={clusters,map,userCoordinate:puckPoint,width:390,height:400,enabled:true,coordinateForCluster:()=>[200,300],getPuckSnapshot:()=>snapshot,safeViewport};
 function Probe(){layout=useLayout(options);return null;}
 await renderer.act(async()=>{tree=renderer.create(h(Probe));});
 await renderer.act(async()=>{layout.recordMarkerGeometry(fixture.id,geometry);layout.onMapIdle();});
 await renderer.act(async()=>{await new Promise(resolve=>setTimeout(resolve,100));});
 const offset=layout.offsets[fixture.id];await renderer.act(async()=>tree.unmount());return offset;
}
(async()=>{const{chromium}=require('C:/Users/craig/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});try{
 const page=await browser.newPage({viewport:{width:872,height:1150},deviceScaleFactor:1.5});
 const measureFile=path.join(out,'measure.html');fs.writeFileSync(measureFile,doc(`<div id="measure" style="position:absolute">${renderMarker(false)}</div>`));await page.goto('file:///'+measureFile.replace(/\\/g,'/'));await page.evaluate(()=>document.fonts.ready);
 const sizes=await page.evaluate(()=>[...document.querySelector('#measure').firstElementChild.children].map(e=>{const r=e.getBoundingClientRect();return{width:r.width,height:r.height};}));
 const bounds=r=>({left:-r.width/2,right:r.width/2,top:-r.height,bottom:0});const geometry={bounds:bounds(sizes[0]),compactBounds:bounds(sizes[1]),dock:[0,0]};
 let cards='',rows=[];
 for(const scenario of ['ordinary clearance','full marker cannot fit nearby']){const puckPoint=scenario.startsWith('ordinary')?[195,298]:[200,300-sizes[0].height/2];
  for(const before of [true,false]){const offset=await layoutFor(before,geometry,puckPoint,scenario.startsWith('full')),compact=!!offset?.compact,pos=offset?.coordinate??[200,300];
   if(!before)assert(!compact,'candidate must retain rich presentation');if(scenario.startsWith('ordinary'))assert(offset,'ordinary clearance must still move');if(!before&&!scenario.startsWith('ordinary'))assert(!offset,'impossible clearance stays at original anchor');
   rows.push({scenario,before,offset:offset??null,compact,geometry});
   cards+=`<section class="card"><b>${before?'Before':'Updated'} · ${scenario}</b><div class="surface"><svg class="leader" width="390" height="400">${offset?`<line x1="200" y1="300" x2="${pos[0]}" y2="${pos[1]}" stroke="#556e79" stroke-width="1"/>`:''}</svg><div class="puck" style="left:${puckPoint[0]}px;top:${puckPoint[1]}px"></div><div class="marker" style="left:${pos[0]}px;top:${pos[1]}px">${renderMarker(compact)}</div></div><p>${compact?'Count-only fallback removes venue graphics and badges':offset?'Full marker moved; venue graphics and badges retained':'Full marker retained at its real location'}</p></section>`;
  }
 }
 console.log(JSON.stringify({sizes,rows}));assert(rows.find(r=>r.before&&r.scenario.startsWith('full')).compact,'fixture must reproduce original fallback');
 fs.writeFileSync(path.join(out,'preview.html'),doc(`<h1>Preserve cluster formatting beside the location dot</h1><p>Actual Hybrid marker, shared measurement wrapper and before/after layout hooks. Fixture logo and simulated map projection/location; this is not a native Mapbox screenshot.</p><div class="grid">${cards}</div>`));await page.goto('file:///'+path.join(out,'preview.html').replace(/\\/g,'/'));await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(out,'comparison.png'),fullPage:true});fs.writeFileSync(path.join(out,'RENDER.json'),JSON.stringify({method:'Actual Hybrid marker and shared layout hook with browser measurements; simulated map, no native map interaction',rows},null,2));console.log(JSON.stringify({sizes,scenarios:rows.map(({scenario,before,compact,offset})=>({scenario,before,compact,offset}))}));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
