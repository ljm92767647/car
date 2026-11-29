/* Shared camera and loading-photo framing, calibrated from the supplied 992 GLB. */
(() => {
  'use strict';
  const INITIAL_YAW = -0.82, INITIAL_PITCH = 0.08;
  const calibration = {"size":[2.0270518803510384,1.3053892870814958,4.543090957185081],"points":[[0.135816,0.479688,2.257484],[0.941618,0.540739,-1.612311],[0.808292,0.154282,1.900658],[0.170695,1.301265,-0.140479],[-0.308969,0.479321,2.236971],[0.836967,0.468304,-1.888344],[0.784726,0.148601,1.914597],[0,1.305389,-0.201673],[-0.381791,0.477597,2.220814],[0.81075,0.471361,-1.943211],[-0.166185,1.301098,-0.313708],[-0.395206,0.481324,2.215478],[0.787063,0.444072,-1.988967],[0.900515,0.020101,1.321764],[0.76301,0.475903,-2.024834],[0.892735,0.018203,1.322171],[-0.248931,1.297311,-0.317773],[-0.409669,0.486655,2.208175],[-0.245481,1.292835,-0.411096],[-0.506046,0.420407,2.156519],[0.76287,0.446474,-2.026616],[0.892872,0.01298,1.295901],[-0.326595,1.286968,-0.414772],[-0.789715,0.431147,1.979266],[0.73807,0.448548,-2.05865],[0.724638,0.449331,-2.073799],[-0.322325,1.27958,-0.50756]]};
  const tanV = Math.tan(32 * Math.PI / 360);
  const photoCache = new WeakMap();
  let size = calibration.size;
  const orbitProfile = [[0.002603463086431853,-0.1609864043082877],[0.09682115026350803,-0.41855039188605403],[0.10011899312661901,-0.4232573854799183],[0.20400745710713894,-0.512928384313895],[1.357869329383233,-0.6483895463493863],[1.357869365270533,-0.6483895497660939],[1.3755373818710452,-0.6497088967586743],[1.3999968803936156,-0.6508215128700118],[1.4406747319355628,-0.650347847287599],[1.4639524515475961,-0.6492902273563763],[1.533498502488841,-0.6458556819266371],[1.5556818951235847,-0.6426887509569621],[2.2700434415777737,-0.5364333860487258],[2.2715454785925404,-0.535145381857983],[2.295158362990151,-0.2736523828443123],[2.2953202969264614,-0.27184439519475206],[2.295399783313657,-0.27073738795440466],[2.295399783313657,-0.27073640447778785],[2.295332582929561,-0.26953540071473064],[2.2715454785925404,-0.0025843821492328445],[2.269278356374538,0.011465624403180108],[2.150495361898197,0.32830459704234627],[2.1488474127162815,0.3305366121253609],[0.8823109272076484,0.5813786413353463],[0.8720816638835767,0.5833966161437567],[0.7957369436462198,0.5975965879790726],[0.7313718324380405,0.6087425370936497],[0.7087356788963343,0.6124306340113364],[0.6431690896305794,0.6222725527366648],[0.6163589975043183,0.6259946243011141],[0.5996725310737543,0.6280725613808282],[0.5941744313946117,0.6287196293900468],[0.5271304602435432,0.6365246190303495],[0.5061888159765381,0.6386925591216628],[0.4995154626775799,0.6393366468987092],[0.4137145984758603,0.6460695874220443],[0.4050584642948551,0.6467335831500007],[0.3104144563433275,0.6512195478248171],[0.20167345847919288,0.6526946435407475],[0.13541845674622516,0.6512755761896536],[0.07385346128374042,0.6475285898842451],[0.013145463247326022,0.6418265712739022],[0.0072495367620244305,0.5696255593226571]];
  function fit(width, height, pitch = INITIAL_PITCH) {
    const [sx, sy, sz] = size, span = Math.max(sx, sz);
    const elevation = Math.atan2(sy * 0.32, span * 1.06);
    const ce = Math.cos(elevation), se = Math.sin(elevation), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const tanH = tanV * width / height, safeH = tanH * .97, safeV = tanV * .96;
    const support = ([x,y,z]) => {
      const localY = cp*y + sp*z, localZ = -sp*y + cp*z;
      const radial = Math.hypot(x,localZ);
      return Math.max(...orbitProfile.map(([r,h])=>r*radial+h*localY));
    };
    const upper = support([0,se+ce/safeV,ce-se/safeV]);
    const lower = support([0,se-ce/safeV,ce+se/safeV]);
    // Center the true rotating silhouette, rather than an empty rectangular box.
    const offset = (upper-lower)*safeV/2;
    const distance = Math.max(.2,(upper+lower)/2,
      support([1/safeH,se,ce]),support([-1/safeH,se,ce])) + .004;
    const target = [0,sy/2*cp+ce*offset,sy/2*sp-se*offset];
    const position = [0,target[1]+se*distance,target[2]+ce*distance];
    const project = point => {
      const cy=Math.cos(INITIAL_YAW),sn=Math.sin(INITIAL_YAW);
      const x=cy*point[0]+sn*point[2],z0=-sn*point[0]+cy*point[2],y0=point[1]-sy/2;
      const y=cp*y0-sp*z0,z=sp*y0+cp*z0,depth=distance-se*y-ce*z;
      return [(1+x/(depth*tanH))*width/2,(1-(ce*y-se*z-offset)/(depth*tanV))*height/2];
    };
    return {position,target,distance,offset,project};
  }
  function alphaBounds(img) {
    if (photoCache.has(img)) return photoCache.get(img);
    if (!img.complete || !img.naturalWidth) return null;
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext('2d', {willReadFrequently:true}); ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
    let l=c.width, r=0, t=c.height, b=0;
    for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++) if(pixels[(y*c.width+x)*4+3]>20){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
    const bounds={l,t,w:r-l+1,h:b-t+1}; photoCache.set(img,bounds); return bounds;
  }
  function placePhoto(img, host, entry) {
    const r=host.getBoundingClientRect(), base=entry.getBoundingClientRect(), bounds=alphaBounds(img);
    if(!bounds || !r.width || !r.height) return;
    const points=calibration.points.map(fit(r.width,r.height).project);
    const left=Math.min(...points.map(p=>p[0])), right=Math.max(...points.map(p=>p[0]));
    const top=Math.min(...points.map(p=>p[1])), bottom=Math.max(...points.map(p=>p[1]));
    const scale=Math.min((right-left)/bounds.w,(bottom-top)/bounds.h);
    Object.assign(img.style,{maxWidth:'none',maxHeight:'none',transform:'none',visibility:entry.querySelector('.entry-hero3d[data-ready="1"]')?'hidden':'visible',
      width:img.naturalWidth*scale+'px',height:img.naturalHeight*scale+'px',
      left:r.left-base.left+(left+right-bounds.w*scale)/2-bounds.l*scale+'px',
      top:r.top-base.top+(top+bottom-bounds.h*scale)/2-bounds.t*scale+'px'});
  }
  window.CarHeroFraming={fit,placePhoto,INITIAL_YAW,INITIAL_PITCH,setModelSize(value){size=[value.x,value.y,value.z];}};
})();
