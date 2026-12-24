/* Fixed orthographic camera. X runs along the hotel, Y goes into it, Z is up.
   The renderer keeps the static colour and depth buffers between frames. */
(() => {
  'use strict';

  const clamp = (v, max = 1) => Math.max(0, Math.min(max, v));
  const rgba = (r, g, b) => (255 << 24) | (clamp(b, 255) << 16) | (clamp(g, 255) << 8) | clamp(r, 255);
  const tint = (c, k) => rgba((c >>> 16) * k, (c >> 8 & 255) * k, (c & 255) * k);
  const tau = Math.PI * 2;
  const views = {
    cutaway: [618, 453, .934], hotel: [600, 450, 1], lifts: [435, 340, 1.32],
    libraries: [927, 580, 1.77], entrance: [732, 653, 1.68]
  };

  // Scan each triangle at pixel centres. The camera is parallel, so depth
  // varies linearly across a triangle, including sloped stairs and roof tiles.
  function triangle(surface, a, b, c, colour, room) {
    if (a[1] > b[1]) [a, b] = [b, a];
    if (b[1] > c[1]) [b, c] = [c, b];
    if (a[1] > b[1]) [a, b] = [b, a];
    const { width, height, depth, pixels, zones } = surface;
    const top = Math.max(0, Math.ceil(a[1] - .5)), bottom = Math.min(height, Math.ceil(c[1] - .5));
    if (bottom <= top) return;
    const ax = (c[0] - a[0]) / (c[1] - a[1]), az = (c[2] - a[2]) / (c[1] - a[1]);
    const middle = b[0] - a[0] - ax * (b[1] - a[1]);
    if (Math.abs(middle) < 1e-7) return;
    const dz = (b[2] - a[2] - az * (b[1] - a[1])) / middle;
    const bx = (b[0] - a[0]) / (b[1] - a[1] || 1), cx = (c[0] - b[0]) / (c[1] - b[1] || 1);
    for (let y = top; y < bottom; y++) {
      const dy = y + .5 - a[1];
      const x1 = a[0] + ax * dy, x2 = y + .5 < b[1] ? a[0] + bx * dy : b[0] + cx * (y + .5 - b[1]);
      const lo = Math.max(0, Math.ceil(Math.min(x1, x2) - .5));
      const hi = Math.min(width, Math.ceil(Math.max(x1, x2) - .5));
      let z = a[2] + az * dy + dz * (lo + .5 - x1);
      for (let p = y * width + lo, end = y * width + hi; p < end; p++, z += dz) {
        if (z >= depth[p] - .0001) {
          pixels[p] = colour;
          depth[p] = z;
          if (zones) zones[p] = room;
        }
      }
    }
  }

  function geometry(surface, camera, scale, groups, cutaway) {
    // Both layouts use the same mesh builders. The two foreground wings
    // turn across the loading hall in the open-roof view.
    let project = camera;
    function place(dx=0,dy=0,dz=0,turn=false,sx=1,sy=1) {
      project = turn ? (x,y,z)=>camera(dx+y*sy,dy+x*sx,dz+z)
                     : (x,y,z)=>camera(dx+x*sx,dy+y*sy,dz+z);
    }
    let room = 0;
    function zone(name) {
      if (!groups.includes(name)) groups.push(name);
      room = groups.indexOf(name);
    }
    function face(points, colour, exposure = 1) {
      const first = project(...points[0]);
      let prev = project(...points[1]);
      const shade = tint(colour, exposure);
      for (let i = 2; i < points.length; i++) {
        const end = project(...points[i]);
        triangle(surface, first, prev, end, shade, room);
        prev = end;
      }
    }
    function box(x, y, z, w, d, h, colour) {
      // Only the left, front and top faces can face this fixed camera.
      const X = x + w, Y = y + d, Z = z + h;
      if (w && h) face([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]], colour);
      if (d && h) face([[x,y,z],[x,Y,z],[x,Y,Z],[x,y,Z]], colour, .66);
      if (w && d) face([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]], colour, 1.22);
    }
    function rod(a, b, r, colour, endRadius = r, n = 6) {
      const len = Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
      if (!len) return;
      const [dx,dy,dz] = b.map((v,i) => (v-a[i])/len);
      const horizontal = Math.hypot(dx,dy);
      const u = horizontal ? [-dy/horizontal, dx/horizontal, 0] : [1,0,0];
      const v = [-dz*u[1], dz*u[0], dx*u[1]-dy*u[0]];
      const start = [], end = [];
      for (let i = 0; i < n; i++) {
        const angle = i*tau/n;
        const normal = u.map((c,j) => c*Math.cos(angle)+v[j]*Math.sin(angle));
        start.push(a.map((c,j) => c+r*normal[j]));
        end.push(b.map((c,j) => c+endRadius*normal[j]));
      }
      for (let i = 0; i < n; i++) {
        const j = (i+1)%n, angle = (i+.5)*tau/n;
        const key = (k) => u[k]*Math.cos(angle)+v[k]*Math.sin(angle);
        face([start[i], start[j], end[j], end[i]], colour,
          .79+.17*key(0)-.28*key(1)+.35*key(2));
      }
      if (endRadius) face(end, colour, 1.17);
      if (r) face(start, colour, .68);
    }
    function orb(x,y,z,r,h,colour,n = 8) {
      rod([x,y,z-h],[x,y,z-h*.34],r*.33,colour,r,n);
      rod([x,y,z-h*.34],[x,y,z+h*.42],r,colour,r*.95,n);
      rod([x,y,z+h*.42],[x,y,z+h],r*.95,colour,r*.38,n);
    }

    // Project locally drawn lettering into the vertical face of a sign.
    function lettering(x,y,z,w,h,str,colour,family='Georgia',weight='bold') {
      const plaque = document.createElement('canvas');
      plaque.width = Math.ceil(w * scale * 2); plaque.height = Math.ceil(h * scale * 2);
      const pen = plaque.getContext('2d');
      pen.font = weight + ' ' + plaque.height * .92 + 'px ' + family;
      pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillStyle = '#fff';
      pen.fillText(str, plaque.width/2, plaque.height*.54, plaque.width);
      const mask = pen.getImageData(0,0,plaque.width,plaque.height).data;
      let origin = project(x,y,z+h), right = project(x+w,y,z+h);
      if (right[0]<origin[0]) [origin,right]=[right,origin];
      const [ox,oy,oz] = origin, bottom = project(x,y,z);
      const span = right[0]-ox, tall=bottom[1]-project(x,y,z+h)[1], drop=project(x,y,z+h)[2]-bottom[2];
      const {width,height,pixels,depth,zones} = surface;
      for (let px = Math.max(0,Math.ceil(ox-.5)); px < Math.min(width,ox+span-.5); px++) {
        const u = (px+.5-ox)/span;
        const top = oy+(right[1]-oy)*u;
        for (let py = Math.max(0,Math.ceil(top-.5)); py < Math.min(height,top+tall-.5); py++) {
          const v = (py+.5-top)/tall;
          const alpha = mask[4*(Math.floor(u*plaque.width)+plaque.width*Math.floor(v*plaque.height))+3]/255;
          const p = py*width+px, d = oz+(right[2]-oz)*u-v*drop;
          if (alpha && d >= depth[p]-.05) {
            const under = pixels[p];
            pixels[p] = rgba((under&255)*(1-alpha)+(colour>>16)*alpha,
              (under>>8&255)*(1-alpha)+(colour>>8&255)*alpha,
              (under>>16&255)*(1-alpha)+(colour&255)*alpha);
            depth[p]=d;
            if (zones) zones[p]=room;
          }
        }
      }
    }
    function lamp(x,y,z,r,c,power=1,halo=.15) {
      surface.lamps.push([project(x,y,z),r,c,power,halo]);
    }
    return { box, face, rod, orb, lettering, lamp, zone, place, cutaway, scale };
  }

  // Soft light on nearby geometry plus a smaller lens halo. Depth keeps
  // light in its room, even where the projections of two floors overlap.
  function illuminate(surface, scale) {
    const { pixels, depth, width, height } = surface;
    for (const [[x,y,z],r,c,power,halo] of surface.lamps) {
      const radius = r*scale, rr = radius*radius;
      for (let py=Math.max(0,Math.floor(y-radius)); py<Math.min(height,y+radius); py++) {
        const yy = (py-y)**2;
        for (let px=Math.max(0,Math.floor(x-radius)); px<Math.min(width,x+radius); px++) {
          const d = (yy + (px-x)**2)/rr;
          if (d>1) continue;
          const p=py*width+px, dz=(depth[p]-z)/r, original=pixels[p];
          const k = power*(Math.max(0,1-d-dz*dz)**3 + (dz<.52 ? halo*(1-d)**6 : 0));
          if (!k) continue;
          pixels[p] = rgba((original&255)+(c>>16)*k,(original>>8&255)+(c>>8&255)*k,
            (original>>16&255)+(c&255)*k);
        }
      }
    }
    surface.lamps.length = 0;
  }

  // Short-range screen-space contact shade and a little grain on masonry.
  function finish(surface, scale) {
    const { pixels,depth,width,height } = surface;
    const offsets = [2,6,13].map(d=>Math.max(1,Math.round(d*scale)));
    const pad=offsets[2];
    for(let y=pad;y<height-pad;y++) for(let x=pad;x<width-pad;x++) {
      const p=y*width+x, d=depth[p];
      if (d < -2000) continue;
      let shade=0;
      for(let j=0;j<3;j++) {
        const u=offsets[j], v=u*width;
        const a=depth[p-u]-d,b=depth[p+u]-d,c=depth[p-v]-d,e=depth[p+v]-d;
        const bias=u/scale*2.25;
        shade+=((a>bias&&a<85)+(b>bias&&b<85)+(c>bias&&c<85)+(e>bias&&e<85))*(.067-.011*j);
      }
      const col=pixels[p], grain=(((Math.imul(p^p>>>7,0x45d9f3b)>>>23)&255)/255-.5)*.075;
      const k=1-shade+grain;
      pixels[p]=rgba((col&255)*k,(col>>8&255)*k,(col>>16&255)*k);
    }
  }

  function create(canvas, model) {
    const ctx=canvas.getContext('2d',{alpha:false});
    if (!ctx) throw Error('Ember needs a canvas with a 2D context.');
    let view='cutaway', base, working, frame, art, lastLights, lit, groups;
    function build() {
      const width=canvas.width, height=canvas.height;
      if (!width || !height) throw Error('The hotel canvas needs a non-zero size.');
      const [cx,cy,zoom]=views[view];
      const cutaway=view!=='hotel';
      const scale=Math.min(width/1200,height/900)*zoom;
      const project=cutaway ? (x,y,z)=>[
        width/2+scale*(307+.707107*(x-y)-cx),
        height/2+scale*(671-.353553*(x+y)-.866025*z-cy),
        -.612372*(x+y)+.5*z
      ] : (x,y,z)=>[
        width/2+scale*(310+.848*x-.530*y-cx),
        height/2+scale*(846-.224*x-.358*y-.906*z-cy),
        -.480*x-.769*y+.423*z
      ];
      ctx.save();ctx.resetTransform();model.sky(ctx,width,height,cutaway);ctx.restore();
      const count=width*height;
      const sky=ctx.getImageData(0,0,width,height);
      groups=['background','outside'];
      base={width,height,pixels:new Uint32Array(sky.data.buffer),depth:new Float32Array(count).fill(-5000),
        zones:new Uint8Array(count), lamps:[]};
      model.structure(geometry(base,project,scale,groups,cutaway));
      finish(base,scale);
      illuminate(base,scale);
      frame=ctx.createImageData(width,height);
      working={width,height,pixels:new Uint32Array(frame.data.buffer),depth:new Float32Array(count),lamps:[]};
      art=geometry(working,project,scale,groups,cutaway);
      lit=new Uint32Array(count);
      lastLights=null;
    }
    function render(state={}) {
      if (!base || base.width!==canvas.width || base.height!==canvas.height) build();
      const levels=groups.map(id=>clamp(state.lights?.[id] ?? 1));
      if (!lastLights || levels.some((v,i)=>v!==lastLights[i])) {
        for (let i=0;i<lit.length;i++) {
          const c=base.pixels[i], f=levels[base.zones[i]];
          lit[i]=f===1 ? c : rgba((c&255)*(.22+.78*f),(c>>8&255)*(.28+.72*f),(c>>16&255)*(.47+.53*f));
        }
        lastLights=levels;
      }
      working.depth.set(base.depth);working.pixels.set(lit);
      model.actors(art,state);
      illuminate(working,art.scale);
      ctx.putImageData(frame,0,0);
    }
    function setView(name) {
      if (!Object.hasOwn(views,name)) throw RangeError('Unknown hotel view: '+name);
      if (view!==name) { view=name; base=working=art=frame=lit=null; }
    }
    return {render, setView};
  }
  globalThis.EmberProjection = Object.freeze({create});
})();
