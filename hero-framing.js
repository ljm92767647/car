/* Shared camera and loading-photo framing, calibrated from the supplied 992 GLB. */
(() => {
  'use strict';
  const INITIAL_YAW = -0.82, INITIAL_PITCH = 0.08;
  const calibration = {"size":[2.0270518803510384,1.3053892870814958,4.543090957185081],"points":[[0.135816,0.479688,2.257484],[0.941618,0.540739,-1.612311],[0.808292,0.154282,1.900658],[0.170695,1.301265,-0.140479],[-0.308969,0.479321,2.236971],[0.836967,0.468304,-1.888344],[0.784726,0.148601,1.914597],[0,1.305389,-0.201673],[-0.381791,0.477597,2.220814],[0.81075,0.471361,-1.943211],[-0.166185,1.301098,-0.313708],[-0.395206,0.481324,2.215478],[0.787063,0.444072,-1.988967],[0.900515,0.020101,1.321764],[0.76301,0.475903,-2.024834],[0.892735,0.018203,1.322171],[-0.248931,1.297311,-0.317773],[-0.409669,0.486655,2.208175],[-0.245481,1.292835,-0.411096],[-0.506046,0.420407,2.156519],[0.76287,0.446474,-2.026616],[0.892872,0.01298,1.295901],[-0.326595,1.286968,-0.414772],[-0.789715,0.431147,1.979266],[0.73807,0.448548,-2.05865],[0.724638,0.449331,-2.073799],[-0.322325,1.27958,-0.50756]]};
  const tanV = Math.tan(32 * Math.PI / 360);
  const photoCache = new WeakMap();
  let size = calibration.size;
  function fit(width, height, pitch = INITIAL_PITCH) {
    const [sx, sy, sz] = size, span = Math.max(sx, sz);
    const elevation = Math.atan2(sy * 0.32, span * 1.06);
    const ce = Math.cos(elevation), se = Math.sin(elevation), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const tanH = tanV * width / height, orbit = Math.hypot(sx, sz) / 2;
    let distance = span * 1.06;
    // The support of the full rotating box against each of the four frustum planes.
    for (const sign of [-1, 1]) {
      for (const plane of [[sign / (tanH * .88), se, ce], [0, se + sign * ce / (tanV * .80), ce - sign * se / (tanV * .80)]]) {
        const [x, y, z] = plane, localY = cp * y + sp * z, localZ = -sp * y + cp * z;
        distance = Math.max(distance, orbit * Math.hypot(x, localZ) + sy / 2 * Math.abs(localY));
      }
    }
    const target = [0, sy / 2 * cp, sy / 2 * sp];
    const position = [0, target[1] + se * distance, target[2] + ce * distance];
    const project = point => {
      const cy = Math.cos(INITIAL_YAW), sn = Math.sin(INITIAL_YAW);
      const x = cy * point[0] + sn * point[2], z0 = -sn * point[0] + cy * point[2], y0 = point[1] - sy / 2;
      const y = cp * y0 - sp * z0, z = sp * y0 + cp * z0, depth = distance - se * y - ce * z;
      return [(1 + x / (depth * tanH)) * width / 2, (1 - (ce * y - se * z) / (depth * tanV)) * height / 2];
    };
    return {position, target, distance, project};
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
