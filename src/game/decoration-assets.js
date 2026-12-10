// Shared library additions: editor and game consume exactly the same definitions.
const EXPANSION_DECORATION_ASSETS = {
  canopySunbeams: {label:'Canopy Sunbeams · God Rays',renderer:'canopySunbeams',width:650,defaultColor:'#ffe8ae',defaultFade:85,period:10000,defaultSettings:{pulseAmount:0}},
  dappledSunlight: {label:'Dappled Sunlight',renderer:'dappledSunlight',width:350,defaultColor:'#ffe7a0',defaultFade:85,period:9000,defaultSettings:{pulseAmount:0}},
  sunlitMotes: {label:'Sunlit Floating Motes',renderer:'sunlitMotes',width:320,defaultColor:'#fff1c8',defaultFade:80,period:11000,defaultSettings:{pulseAmount:0}},
  fireflyGathering: {label:'Firefly Gathering',renderer:'fireflyGathering',width:300,defaultColor:'#ffe38a',defaultFade:88,period:7000,defaultSettings:{pulseAmount:0}},
  moonlightShaft: {label:'Soft Moonlight Shaft',renderer:'moonlightShaft',width:600,defaultColor:'#cfddff',defaultFade:92,period:14000,defaultSettings:{pulseAmount:0}},
};

Object.assign(EXPANSION_DECORATION_ASSETS,{
  "woodlandMeadowGrass": {"label":"Short Meadow Grass","file":"assets/decorations/custom/woodland-meadow-grass-animated.png","width":300,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":900},
  "woodlandSeedGrass": {"label":"Tall Seed Grass","file":"assets/decorations/custom/woodland-seed-grass-animated.png","width":260,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":900},
  "woodlandCloverGrass": {"label":"Clover & Ladybird","file":"assets/decorations/custom/woodland-clover-grass-animated.png","width":290,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":850},
  "woodlandFernGrass": {"label":"Fern & Woodland Grass","file":"assets/decorations/custom/woodland-fern-grass-animated.png","width":320,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":1000},
  // Legacy pair stays renderable in older saved scenes; the palette offers separate colors.
  "woodlandButterflies": {"label":"Butterfly Companions","file":"assets/decorations/custom/woodland-butterflies-animated.png","width":150,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":200},
  "woodlandRobin": {"label":"Robin · Proud Chirp","file":"assets/decorations/custom/woodland-robin-animated.png","width":155,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":650},
  "woodlandBlueTit": {"label":"Blue Tit · Determined Flight","file":"assets/decorations/custom/woodland-blue-tit-animated.png","width":175,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":160},
  "woodlandRabbit": {"label":"Rabbit · Floppy Ear","file":"assets/decorations/custom/woodland-rabbit-animated.png","width":240,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":750},
  "woodlandSnail": {"label":"Snail · Peekaboo","file":"assets/decorations/custom/woodland-snail-animated.png","width":170,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":750},
  "woodlandBumblebee": {"label":"Bumblebee · Pollen Sneeze","file":"assets/decorations/custom/woodland-bumblebee-animated.png","width":135,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":320},
  "woodlandFrog": {"label":"Frog · Bubble Pop","file":"assets/decorations/custom/woodland-frog-animated.png","width":210,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":700},
  "woodlandBeaver": {"label":"Beaver · Twig Nibble","file":"assets/decorations/custom/woodland-beaver-animated.png","width":255,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":700},
  "woodlandPineMarten": {"label":"Pine Marten · Playful Roll","file":"assets/decorations/custom/woodland-pine-marten-animated.png","width":280,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":450},
  "woodlandBluebells": {"label":"Bluebell Patch","file":"assets/decorations/custom/woodland-bluebells-animated.png","width":260,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":950},
  "woodlandButtercupsDaisies": {"label":"Buttercup & Daisy Patch","file":"assets/decorations/custom/woodland-buttercups-daisies-animated.png","width":300,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":1000},
});

Object.assign(EXPANSION_DECORATION_ASSETS,{
  "woodlandBlueButterfly": {"label":"Blue Butterfly","file":"assets/decorations/custom/woodland-blue-butterfly-animated.png","width":100,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":210},
  "woodlandYellowButterfly": {"label":"Yellow Butterfly","file":"assets/decorations/custom/woodland-yellow-butterfly-animated.png","width":100,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":230},
  "woodlandRaccoon": {"label":"Raccoon · Acorn Balance","file":"assets/decorations/custom/woodland-raccoon-animated.png","width":250,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":650},
  "woodlandBadger": {"label":"Badger · Sleepy Stretch","file":"assets/decorations/custom/woodland-badger-animated.png","width":245,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":800},
  "woodlandFawn": {"label":"Fawn · Leaf Sneeze","file":"assets/decorations/custom/woodland-fawn-animated.png","width":255,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":650},
  "woodlandDragonfly": {"label":"Dragonfly · Dewdrop Wobble","file":"assets/decorations/custom/woodland-dragonfly-animated.png","width":145,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":250},
  "woodlandLadybird": {"label":"Ladybird · Topsy-Turvy","file":"assets/decorations/custom/woodland-ladybird-animated.png","width":140,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":600},
  "woodlandInchworm": {"label":"Inchworm · Leaf Lunch","file":"assets/decorations/custom/woodland-inchworm-animated.png","width":190,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":700},
  "woodlandMushroomFamily": {"label":"Mushroom Family · Cap Wiggle","file":"assets/decorations/custom/woodland-mushroom-family-animated.png","width":290,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":850},
  "woodlandDandelion": {"label":"Dandelion · Seed Sneeze","file":"assets/decorations/custom/woodland-dandelion-animated.png","width":250,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":800},
  "woodlandAcornSprite": {"label":"Acorn Sprite · Leaf Peekaboo","file":"assets/decorations/custom/woodland-acorn-sprite-animated.png","width":170,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":650},
  "woodlandMossSprite": {"label":"Moss Sprite · Leaf Tumble","file":"assets/decorations/custom/woodland-moss-sprite-animated.png","width":200,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":500},
  "halloweenPumpkinJester": {"label":"Pumpkin Jester · Lid Hiccup","file":"assets/decorations/custom/halloween-pumpkin-jester-animated.png","width":240,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":600},
  "halloweenMummy": {"label":"Mummy · Bandage Tangle","file":"assets/decorations/custom/halloween-mummy-animated.png","width":230,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":650},
  "halloweenWitchCat": {"label":"Witch Cat · Slipping Hat","file":"assets/decorations/custom/halloween-witch-cat-animated.png","width":235,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":700},
  "halloweenCauldron": {"label":"Cauldron · Bubble Burp","file":"assets/decorations/custom/halloween-cauldron-animated.png","width":235,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":700},
  // Retain the saved candy-corn ID when replacing its artwork with the dancing pumpkin.
  "halloweenCandyCorn": {"label":"Dancing Pumpkin · Happy Jig","file":"assets/decorations/custom/halloween-dancing-pumpkin-animated.png","width":165,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":450},
  "christmasSnowman": {"label":"Snowman · Carrot Sneeze","file":"assets/decorations/custom/christmas-snowman-animated.png","width":255,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":650},
  "christmasPenguin": {"label":"Penguin · Belly Flop","file":"assets/decorations/custom/christmas-penguin-animated.png","width":235,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":500},
  "christmasGingerbread": {"label":"Gingerbread · Icing Wiggle","file":"assets/decorations/custom/christmas-gingerbread-animated.png","width":200,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":500},
  "christmasElf": {"label":"Little Elf · Ribbon Tangle","file":"assets/decorations/custom/christmas-elf-animated.png","width":250,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":650},
  "christmasStockingMouse": {"label":"Stocking Mouse · Peekaboo","file":"assets/decorations/custom/christmas-stocking-mouse-animated.png","width":210,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":700},
});

Object.assign(EXPANSION_DECORATION_ASSETS,{
  "christmasGreenSockMouse": {"label":"Gray Mouse · Pom-Pom Sock","file":"assets/decorations/custom/christmas-green-sock-mouse-animated.png","width":220,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":650},
  "christmasBlueSockMouse": {"label":"Cream Mouse · Candy Cane Sock","file":"assets/decorations/custom/christmas-blue-sock-mouse-animated.png","width":220,"frames":3,"animation":"loop","anchor":[0.5,1],"frameMs":700},
  "christmasCheekySnowflake": {"label":"Snowflake · Cheeky Wink","file":"assets/decorations/custom/christmas-cheeky-snowflake-animated.png","width":170,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":600},
  "christmasGigglingSnowflake": {"label":"Snowflake · Frosty Giggle","file":"assets/decorations/custom/christmas-giggling-snowflake-animated.png","width":175,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":650},
  "christmasRibbonBirds": {"label":"Festive Birds · Ribbon Flight","file":"assets/decorations/custom/christmas-ribbon-birds-animated.png","width":340,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":320},
  "christmasStarRobin": {"label":"Robin · Christmas Star Lift","file":"assets/decorations/custom/christmas-star-robin-animated.png","width":200,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":340},
  "christmasFlyingReindeer": {"label":"Flying Reindeer · Joyful Kick","file":"assets/decorations/custom/christmas-flying-reindeer-animated.png","width":245,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":450},
  "halloweenLanternRaven": {"label":"Raven · Pumpkin Lantern Flight","file":"assets/decorations/custom/halloween-lantern-raven-animated.png","width":215,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":330},
  "halloweenHarvestOwl": {"label":"Harvest Owl · Pumpkin Hat Wobble","file":"assets/decorations/custom/halloween-harvest-owl-animated.png","width":220,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":380},
  "halloweenPumpkinFruitBat": {"label":"Fruit Bat · Pumpkin Delivery","file":"assets/decorations/custom/halloween-pumpkin-fruit-bat-animated.png","width":225,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":300},
  "halloweenRibbonMagpie": {"label":"Magpie · Autumn Ribbon Flutter","file":"assets/decorations/custom/halloween-ribbon-magpie-animated.png","width":230,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":340},
  "halloweenCopperMoth": {"label":"Copper Moth · Harvest Flutter","file":"assets/decorations/custom/halloween-copper-moth-animated.png","width":175,"frames":3,"animation":"loop","anchor":[0.5,0.5],"frameMs":280},
});

const EXPANSION_SPRITE_FRAME_BOUNDS = {
  "christmas-green-sock-mouse-animated.png": {"width":724,"height":2172,"frames":[[143,85,431,595],[143,800,431,603],[143,1503,431,623]]},
  "christmas-blue-sock-mouse-animated.png": {"width":724,"height":2172,"frames":[[133,96,438,571],[133,776,438,615],[133,1508,438,607]]},
  "christmas-cheeky-snowflake-animated.png": {"width":724,"height":2172,"frames":[[65,45,591,615],[65,769,591,615],[65,1493,591,615]]},
  "christmas-giggling-snowflake-animated.png": {"width":724,"height":2172,"frames":[[96,51,531,592],[96,775,531,592],[96,1499,531,592]]},
  "christmas-ribbon-birds-animated.png": {"width":724,"height":2172,"frames":[[11,175,703,440],[11,899,703,440],[11,1623,703,440]]},
  "christmas-star-robin-animated.png": {"width":724,"height":2172,"frames":[[75,47,573,622],[75,771,573,622],[75,1495,573,622]]},
  "christmas-flying-reindeer-animated.png": {"width":724,"height":2172,"frames":[[73,58,569,581],[73,782,569,581],[73,1506,569,581]]},
  "halloween-dancing-pumpkin-animated.png": {"width":724,"height":2172,"frames":[[60,144,577,500],[60,820,577,514],[60,1540,577,491]]},
  "halloween-lantern-raven-animated.png": {"width":724,"height":2172,"frames":[[47,51,630,624],[47,775,630,624],[47,1499,630,624]]},
  "halloween-harvest-owl-animated.png": {"width":724,"height":2172,"frames":[[28,48,669,615],[28,772,669,615],[28,1496,669,615]]},
  "halloween-pumpkin-fruit-bat-animated.png": {"width":724,"height":2172,"frames":[[43,98,635,575],[43,822,635,575],[43,1546,635,575]]},
  "halloween-ribbon-magpie-animated.png": {"width":724,"height":2172,"frames":[[54,105,616,545],[54,829,616,545],[54,1553,616,545]]},
  "halloween-copper-moth-animated.png": {"width":724,"height":2172,"frames":[[26,115,670,519],[26,839,670,519],[26,1563,670,519]]},

  "woodland-blue-butterfly-animated.png": {"width":724,"height":2172,"frames":[[62,101,596,505],[62,825,596,505],[62,1549,596,505]]},
  "woodland-yellow-butterfly-animated.png": {"width":724,"height":2172,"frames":[[68,89,588,511],[68,813,588,511],[68,1537,588,511]]},
  "woodland-raccoon-animated.png": {"width":724,"height":2172,"frames":[[88,107,535,559],[88,822,535,548],[88,1546,535,546]]},
  "woodland-badger-animated.png": {"width":724,"height":2172,"frames":[[89,109,530,549],[89,790,530,586],[89,1520,530,581]]},
  "woodland-fawn-animated.png": {"width":724,"height":2172,"frames":[[55,62,609,609],[55,776,609,575],[55,1486,609,631]]},
  "woodland-dragonfly-animated.png": {"width":724,"height":2172,"frames":[[77,62,569,550],[77,786,569,550],[77,1510,569,550]]},
  "woodland-ladybird-animated.png": {"width":724,"height":2172,"frames":[[91,137,533,498],[91,836,533,516],[91,1542,533,528]]},
  "woodland-inchworm-animated.png": {"width":724,"height":2172,"frames":[[31,249,661,329],[31,961,661,292],[31,1632,661,348]]},
  "woodland-mushroom-family-animated.png": {"width":724,"height":2172,"frames":[[78,116,568,540],[78,807,568,528],[78,1515,568,544]]},
  "woodland-dandelion-animated.png": {"width":724,"height":2172,"frames":[[102,79,572,566],[102,794,572,571],[102,1505,572,586]]},
  "woodland-acorn-sprite-animated.png": {"width":724,"height":2172,"frames":[[75,105,568,571],[75,789,568,571],[75,1499,568,579]]},
  "woodland-moss-sprite-animated.png": {"width":724,"height":2172,"frames":[[98,180,522,433],[98,832,522,470],[98,1630,522,390]]},
  "halloween-pumpkin-jester-animated.png": {"width":724,"height":2172,"frames":[[99,132,503,540],[99,772,503,618],[99,1548,503,544]]},
  "halloween-mummy-animated.png": {"width":724,"height":2172,"frames":[[114,127,465,535],[114,836,465,507],[114,1579,465,477]]},
  "halloween-witch-cat-animated.png": {"width":724,"height":2172,"frames":[[78,74,515,569],[78,806,515,574],[78,1500,515,610]]},
  "halloween-cauldron-animated.png": {"width":724,"height":2172,"frames":[[105,158,514,501],[105,780,514,603],[105,1603,514,457]]},
  "halloween-candy-corn-animated.png": {"width":724,"height":2172,"frames":[[88,151,545,476],[88,838,545,480],[88,1574,545,478]]},
  "christmas-snowman-animated.png": {"width":724,"height":2172,"frames":[[128,122,478,556],[128,806,478,562],[128,1510,478,570]]},
  "christmas-penguin-animated.png": {"width":724,"height":2172,"frames":[[90,166,551,465],[90,884,551,366],[90,1556,551,515]]},
  "christmas-gingerbread-animated.png": {"width":724,"height":2172,"frames":[[125,129,454,544],[125,808,454,549],[125,1536,454,540]]},
  "christmas-elf-animated.png": {"width":724,"height":2172,"frames":[[78,111,533,553],[78,805,533,585],[78,1559,533,496]]},
  "christmas-stocking-mouse-animated.png": {"width":724,"height":2172,"frames":[[158,164,396,515],[158,786,396,637],[158,1558,396,556]]},

  "woodland-frog-animated.png": {"width":724,"height":2172,"frames":[[77,124,569,507],[77,848,569,507],[77,1571,569,508]]},
  "woodland-meadow-grass-animated.png": {"width":724,"height":2172,"frames":[[71,289,569,291],[71,939,569,333],[71,1683,569,310]]},
  "woodland-seed-grass-animated.png": {"width":724,"height":2172,"frames":[[83,156,515,473],[83,816,515,525],[83,1558,515,519]]},
  "woodland-clover-grass-animated.png": {"width":724,"height":2172,"frames":[[59,254,599,371],[59,968,599,373],[59,1688,599,374]]},
  "woodland-fern-grass-animated.png": {"width":724,"height":2172,"frames":[[35,181,653,427],[35,904,653,424],[35,1633,653,419]]},
  "woodland-butterflies-animated.png": {"width":724,"height":2172,"frames":[[29,189,666,310],[29,913,666,310],[29,1637,666,310]]},
  "woodland-robin-animated.png": {"width":724,"height":2172,"frames":[[81,99,552,541],[81,812,552,552],[81,1546,552,542]]},
  "woodland-blue-tit-animated.png": {"width":724,"height":2172,"frames":[[21,111,673,516],[21,835,673,516],[21,1559,673,516]]},
  "woodland-rabbit-animated.png": {"width":724,"height":2172,"frames":[[154,69,427,591],[154,793,427,591],[154,1529,427,579]]},
  "woodland-snail-animated.png": {"width":724,"height":2172,"frames":[[63,126,648,475],[63,892,648,433],[63,1582,648,467]]},
  "woodland-bumblebee-animated.png": {"width":724,"height":2172,"frames":[[60,146,605,483],[60,870,605,483],[60,1594,605,483]]},
  "woodland-beaver-animated.png": {"width":724,"height":2172,"frames":[[143,138,451,522],[143,862,451,522],[143,1586,451,522]]},
  "woodland-pine-marten-animated.png": {"width":724,"height":2172,"frames":[[8,220,696,398],[8,922,696,393],[8,1641,696,385]]},
  "woodland-bluebells-animated.png": {"width":724,"height":2172,"frames":[[95,140,535,472],[95,822,535,472],[95,1545,535,473]]},
  "woodland-buttercups-daisies-animated.png": {"width":724,"height":2172,"frames":[[58,229,601,357],[58,905,601,362],[58,1643,601,368]]},
};

// Analytic light masks stay soft at every size and require no image downloads.
const atmosphericLightTextureCache = new Map();
function atmosphericBeamTexture(kind,rgb,fade){
  const key=[kind,...rgb,Math.round(fade*100)].join(',');
  let texture=atmosphericLightTextureCache.get(key);
  if(texture)return texture;
  texture=document.createElement('canvas');texture.width=texture.height=384;
  const context=texture.getContext('2d'),pixels=context.createImageData(384,384);
  const smooth=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};
  for(let y=0;y<384;y++)for(let x=0;x<384;x++){
    const u=(x+.5)/384,v=(y+.5)/384;
    const envelope=smooth(v/.16)*smooth((1-v)/.30)*smooth(u/.10)*smooth((1-u)/.12);
    let light=0;
    if(kind==='canopySunbeams'){
      for(const [slope,strength] of [[.24,.75],[.56,1],[.89,.65]]){
        const center=.17+slope*v,spread=.009+v*(.026+fade*.038);
        light+=strength*Math.exp(-.5*((u-center)/spread)**2);
      }
    }else{
      const center=.27+.43*v,spread=.035+v*(.05+fade*.06);
      light=Math.exp(-.5*((u-center)/spread)**2);
    }
    const index=(y*384+x)*4;
    pixels.data[index]=rgb[0];pixels.data[index+1]=rgb[1];pixels.data[index+2]=rgb[2];
    pixels.data[index+3]=Math.round(255*Math.min(1,light)*envelope*(kind==='canopySunbeams'?.19:.14));
  }
  context.putImageData(pixels,0,0);
  if(atmosphericLightTextureCache.size>=24)atmosphericLightTextureCache.delete(atmosphericLightTextureCache.keys().next().value);
  atmosphericLightTextureCache.set(key,texture);return texture;
}

function drawAtmosphericDecoration(target,kind,radius,rgb,fade,phase,animate=true){
  const rgba=alpha=>`rgba(${rgb.join(',')},${alpha})`;
  const motion=animate?phase:0;
  if(kind==='canopySunbeams'||kind==='moonlightShaft'){
    target.drawImage(atmosphericBeamTexture(kind,rgb,fade),-radius,-radius,radius*2,radius*2);
  }else if(kind==='dappledSunlight'){
    const patches=[[-.48,-.35,.20,.09,-.4],[.08,-.47,.26,.12,.5],[.47,-.20,.18,.10,-.3],[-.27,.05,.27,.12,.3],[.30,.16,.28,.13,-.5],[-.42,.45,.17,.10,.6],[.10,.51,.22,.11,-.2]];
    patches.forEach(([x,y,rx,ry,angle],index)=>{
      target.save();target.translate(x*radius,y*radius);target.rotate(angle);target.scale(rx*radius,ry*radius);
      const brightness=animate?.13+.07*(Math.sin(motion+index*1.9)+1)/2:.18;
      const gradient=target.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0,rgba(brightness));gradient.addColorStop(Math.max(.05,1-fade),rgba(brightness*.75));gradient.addColorStop(1,rgba(0));
      target.fillStyle=gradient;target.beginPath();target.arc(0,0,1,0,Math.PI*2);target.fill();target.restore();
    });
  }else if(kind==='sunlitMotes'||kind==='fireflyGathering'){
    const fireflies=kind==='fireflyGathering';
    const points=fireflies?[[-.5,.25],[.2,-.45],[.50,.25],[-.25,-.2],[0,.5]]:[[-.5,-.4],[.1,-.55],[.45,-.22],[-.2,0],[.4,.4],[-.5,.5],[.03,.47],[.58,.05]];
    points.forEach(([x,y],index)=>{
      const drift=animate?.035:0;
      const px=radius*(x+drift*Math.sin(motion+index*1.6)),py=radius*(y+drift*Math.cos(motion+index*2.1));
      const brightness=fireflies?(animate?.12+.75*((Math.sin(motion+index*1.7)+1)/2)**2:.65):.48;
      const glowRadius=radius*(fireflies?.052:.022)*(1+fade*.45);
      const gradient=target.createRadialGradient(px,py,0,px,py,glowRadius);
      gradient.addColorStop(0,rgba(brightness));gradient.addColorStop(.15,rgba(brightness*.65));gradient.addColorStop(1,rgba(0));
      target.fillStyle=gradient;target.beginPath();target.arc(px,py,glowRadius,0,Math.PI*2);target.fill();
    });
  }
}
