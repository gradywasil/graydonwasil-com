// Synced from https://watch.arrangedgodly.com/clocks.js by scripts/sync-watch-match.py. Do not edit here: change the app's site and sync.
/* eslint-disable */
// SiteAssets exports the dials without their time layers. Coordinates below use
// a 150 × 184 design space, shared by the small tiles and the large previews.
export const WMClocks = (() => {
  const tau = 2 * Math.PI;
  const pad = n => String(n).padStart(2, '0');
  const h24 = /^h2/.test(new Intl.DateTimeFormat(undefined, {hour:'numeric'}).resolvedOptions().hourCycle);
  const london = new Intl.DateTimeFormat('en-GB', {hour:'2-digit', hourCycle:'h23', timeZone:'Europe/London'});
  const days = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  const months = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
  const white = '#f6f7fc', cream = '#ebe0c8', gold = '#cdab75', blue = '#172137';
  const night = {'night-red':'#f14335','night-cool':'#badaee','night-amber-dress':'#ffa83e','night-mono':'#ddd'};
  const dateX = {bauhaus:117.5,california:117.5,diver:109.5,field:109.5,gmt:109.5,heritage:117.5,
    moonWatch:103.5,pilot:117.5,regulator:115.5,skeleton:117.5,'sp-copper-track':111};
  const analog = new Set([...Object.keys(dateX),'chronograph','chronoDigital','railroad','sector','hands-neon','layer-rays',...Object.keys(night)]);
  const miniSeconds = {chronograph:[45,92],railroad:[75,128],regulator:[75,121],sector:[75,128]};
  const led = ['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001',
    '111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
  function time(date) {
    const hr = date.getHours(), min = date.getMinutes(), sec = date.getSeconds() + date.getMilliseconds()/1000;
    const hour = h24 ? hr : hr%12 || 12;
    const day = days[date.getDay()].toUpperCase(), number = date.getDate(), month = months[date.getMonth()];
    return {date, hr, min, sec, hour, hh:pad(hour), mm:pad(min), ss:pad(Math.floor(sec)), number,
      stamp:day.slice(0,3)+', '+month+' '+number, full:day+', '+month+' '+number,
      text:(h24 ? pad(hour) : hour)+':'+pad(min), second:sec/60, minute:(min+sec/60)/60,
      hours:(hr+min/60+sec/3600)/12};
  }

  function hand(g, turn, length, width, color, tail=0, open=false) {
    g.save();
    g.rotate(turn*tau);
    g.shadowColor = '#0009'; g.shadowBlur = width*.7;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0,tail); g.lineTo(-width*.32,0); g.lineTo(-width*.5,-length*.78);
    g.lineTo(0,-length); g.lineTo(width*.5,-length*.78); g.lineTo(width*.32,0); g.closePath();
    if (open) {
      g.moveTo(0,-length*.2); g.lineTo(width*.29,-length*.76); g.lineTo(0,-length*.91);
      g.lineTo(-width*.29,-length*.76); g.closePath();
    }
    g.fill('evenodd'); g.restore();
  }

  function hands(g,id,t,label) {
    const copper = id==='sp-copper-track', light = ['bauhaus','heritage','railroad','regulator'].includes(id);
    const color = night[id] || (light ? blue : id==='moonWatch' || id==='layer-rays' || id==='regulator' ? gold : white);
    const accent = night[id] || (copper ? '#ff982c' : id==='skeleton' ? '#ff4036' : id==='layer-rays' ? '#87a3df' : gold);
    const r = ['diver','gmt','field','chronograph','chronoDigital'].includes(id) ? 58 : 72;
    if (copper) {
      const start = Math.PI*.75;
      g.strokeStyle=accent; g.lineWidth=1.6; g.lineCap='round'; g.beginPath();
      g.arc(111,92,14.9,start,start+Math.PI*1.5*t.number/31); g.stroke();
    }
    if (dateX[id]) label(t.number,dateX[id],id==='moonWatch'?118:92,copper?13:7,copper?accent:blue,700,'Arial',copper?20:10);
    if (id==='chronoDigital') {
      label(days[t.date.getDay()].slice(0,3).toUpperCase()+' '+t.number,65,72,6,white,700,'monospace',23);
      label(t.hh+':'+t.mm+':'+t.ss,75,112.5,9,white,700,'monospace',55);
    }
    if (id==='gmt') {
      const hour = +london.format(t.date) + t.minute;
      g.save(); g.translate(45,92);
      hand(g,hour/12,6,1.3,white); hand(g,t.minute,9,1,white); g.restore();
      g.save(); g.translate(75,92); hand(g,hour/24,51,3,'#ec9659'); g.restore();
    }
    if (miniSeconds[id]) {
      g.save(); g.translate(...miniSeconds[id]); hand(g,t.second,11,1,accent,2); g.restore();
    }
    if (id==='regulator') {
      g.save(); g.translate(75,63); hand(g,t.hours,10,1.7,blue); g.restore();
    }
    g.translate(75,92);
    const sport = ['diver','gmt','field','pilot'].includes(id);
    if (id!=='regulator') {
      hand(g,t.hours,r*.54,copper?7:sport?6:4.6,id==='hands-neon'?gold:color,4,copper || id==='skeleton');
      if (sport || id==='heritage') {
        g.save(); g.rotate(t.hours*tau);
        g.beginPath(); g.arc(0,-r*.37,sport?4:3,0,tau);
        g.fillStyle=sport?cream:'#e9edf6'; g.fill(); g.lineWidth=1.5; g.strokeStyle=color; g.stroke();g.restore();
      }
    }
    if (id==='hands-neon') { g.shadowColor='#ffc26e'; g.shadowBlur=9; }
    hand(g,t.minute,r*.81,copper?5:3.4,id==='hands-neon'?cream:color,5,copper || id==='skeleton');
    g.shadowBlur=0;
    if (id!=='regulator') {
      g.rotate(t.second*tau); g.fillStyle=accent; g.fillRect(-.48,-r*.87,.96,r*1.05);
      if (copper) { g.strokeStyle=accent; g.lineWidth=1.15; g.beginPath(); g.arc(0,-r*.7,3,0,tau); g.stroke(); }
    }
    g.fillStyle=accent; g.beginPath(); g.arc(0,0,2.35,0,tau); g.fill();
    g.fillStyle=color; g.beginPath(); g.arc(0,0,1,0,tau); g.fill();
  }

  const grid = ['ITLISASAMPM','ACQUARTERDC','TWENTYFIVEX','HALFSTENFTO','PASTERUNINE',
    'ONESIXTHREE','FOURFIVETWO','EIGHTELEVEN','SEVENTWELVE','TENSEOCLOCK'];
  const hourWords = ['TWELVE','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN','ELEVEN'];
  function words(g,t,label,signed) {
    const n = Math.floor(t.min/5), to = n>6;
    const minutes = ['','FIVE','TEN','QUARTER','TWENTY','TWENTYFIVE','HALF'][to?12-n:n];
    const active = new Set([0,1,3,4]);
    function light(word,start) {
      const index=grid.join('').indexOf(word,start);
      for(let i=0;i<word.length;i++) active.add(index+i);
    }
    if(n) { light(minutes,11); light(to?'TO':'PAST',33); }
    else light('OCLOCK',99);
    light(hourWords[(t.hr+Number(to))%12],44);
    for(let y=0;y<10;y++) for(let x=0;x<11;x++){
      const on=active.has(11*y+x);
      g.shadowBlur=on?6:0; g.shadowColor='#8adcff';
      label(grid[y][x],15+12*x,(signed?35:23)+y*(signed?11.7:12.3),9,on?white:'#8993a96b',on?700:400);
    }
    for(let i=0;i<4;i++) label('•',58+i*11,154,10,i<t.min%5?white:'#777');
  }

  function matrix(g,t,label) {
    label(days[t.date.getDay()].slice(0,3).toUpperCase()+' · '+t.number,75,38,7.5,'#ffc759',700,'monospace');
    const text=t.hh+':'+t.mm, pitch=5.35;
    g.fillStyle='#ffb21c'; g.beginPath();
    [...text].forEach((char,i)=>{
      const bits=char===':'?'000010000010000':led[+char];
      for(let k=0;k<15;k++) if(bits[k]==='1') for(let j=0;j<4;j++)
        g.rect(75+(i*4+k%3-9)*pitch+(j%2-1)*pitch/2,80+(Math.floor(k/3)-2)*pitch+(Math.floor(j/2)-1)*pitch/2,2.23,2.23);
    });
    g.shadowColor='#ff8a00'; g.shadowBlur=4; g.fill();
    g.fillRect(25,102,100*t.second,1.3);
  }

  function draw(g,w,h,id,t) {
    g.save(); g.setTransform(w/150,0,0,h/184,0,0); g.clearRect(0,0,150,184);
    g.textAlign='center'; g.textBaseline='middle';
    function label(str,x,y,size,color=white,weight=500,font='Arial',width=134,outline=false) {
      g.font=weight+' '+size+'px '+font; g.fillStyle=color;
      if(outline) { g.strokeStyle=color; g.lineWidth=1.1; g.strokeText(str,x,y,width); }
      else g.fillText(str,x,y,width);
    }
    function date(y,full=false,x=75) {
      label([...(full?t.full:t.stamp)].join(' '),x,y,7.6,'#ffffffde',600,'monospace',120);
    }
    function rail(x,y,length) {
      g.fillStyle='#ffffff40';g.fillRect(x,y,length,1);
      g.fillStyle=cream;g.fillRect(x,y,length*t.second,1.4);
    }
    // The hour ring traces the rounded glass from twelve. Day Ring has 24 ticks.
    if (id==='ring-day' || id==='ring-glow' || id==='sp-snow-globe') {
      const day=id==='ring-day', r=24, half=69-r, side=172-2*r;
      const length=4*half+2*side+tau*r;
      g.save(); g.beginPath(); g.moveTo(75,6);
      g.arcTo(144,6,144,178,r); g.arcTo(144,178,6,178,r);
      g.arcTo(6,178,6,6,r); g.arcTo(6,6,144,6,r); g.lineTo(75,6);
      g.strokeStyle='#ffffff40'; g.lineWidth=day?6:1.5;
      if(day) g.setLineDash([1.4,length/24-1.4]);
      g.stroke();
      if(day) {
        const path=[];
        for(let i=0;i<24;i++) path.push(i<=t.hr?1.6:0,length/24-(i<=t.hr?1.6:0));
        g.setLineDash(path); g.strokeStyle=cream;
      } else {
        g.setLineDash([length*t.minute,length]); g.shadowColor=white; g.shadowBlur=5; g.strokeStyle=white;
      }
      g.stroke();g.restore();
    }
    if(analog.has(id)) hands(g,id,t,label);
    else switch(id) {
      case 'wordClock': case 'sp-night-words': words(g,t,label,id.startsWith('sp')); break;
      case 'sp-amber-signal': matrix(g,t,label); break;
      case 'atelier': case 'ring-day': case 'fx-glow':
        date(31,true); rail(12,97,126);
        if(id==='fx-glow'){g.shadowColor='#ffbf69';g.shadowBlur=10;}
        label(t.text,75,66,54,white,400,'Georgia',124); break;
      case 'stack': case 'fx-extrude': case 'poster': case 'kinetic': {
        const stack=id==='stack'||id==='fx-extrude', poster=id==='poster';
        if(stack) rail(11,159,99);
        if(poster) date(26,false,60);
        const x=stack?36:75, y=stack?66:poster?72:56, dy=stack?53:poster?54:73;
        if(id==='kinetic'){
          const level=166-t.minute*144;
          g.beginPath(); g.moveTo(0,184);
          for(let k=0;k<=150;k++) g.lineTo(k,level+4*Math.sin(k*.045+t.sec*2.4));
          g.lineTo(150,184);g.closePath(); const water=g.createLinearGradient(0,141,0,161);
          water.addColorStop(0,'#cad6e0b8');water.addColorStop(1,'#cad6e000');
          g.fillStyle=water;g.fill();
        }
        const pair=[t.hh,t.mm];
        pair.forEach((v,i)=>{
          const ink = poster ? (i?'#ceb29d':cream) : stack ? (i?cream:white) : (y+i*dy>166-t.minute*144?blue:white);
          const type = poster ? 'Arial' : 'BebasNeue, Arial';
          if(id==='fx-extrude') for(let j=7;j>0;j--) label(v,x-j,y+i*dy-j,59,'#aca594',400,type,47);
          label(v,x,y+i*dy,stack?59:poster?70:76,ink,poster?900:400,type,stack?47:poster?124:74);
        }); break;
      }
      case 'orbital':
        [t.second,t.minute,t.hours%1].forEach((p,i)=>{
          g.lineWidth=4+i; g.lineCap='round'; g.beginPath();g.arc(75,84,62-i*12,0,tau);g.strokeStyle='#ffffff30';g.stroke();
          g.beginPath();g.arc(75,84,62-i*12,-tau/4,tau*(p-.25));g.strokeStyle=[gold,cream,white][i];g.stroke();
        });
        label(t.text,75,82,21,white,700);label(t.number,75,99,9);break;
      case 'flip':
        date(55,true);
        [t.hh,t.mm].forEach((v,i)=>{
          const x=43+64*i,grad=g.createLinearGradient(0,66,0,143);
          grad.addColorStop(0,'#344569');grad.addColorStop(1,'#101e38');g.fillStyle=grad;
          g.beginPath();g.roundRect(x-31,66,62,77,6);g.fill();label(v,x,105,44,white,700,'Arial',54);
          g.fillStyle='#0009';g.fillRect(x-31,103,62,2);
        });break;
      case 'retroLCD':
        g.fillStyle=cream;g.fillRect(18,50,114,1);
        label(t.stamp,75,67,10,cream,700,'monospace');
        label(t.hh+':'+t.mm,65,103,57,cream,400,'VT323, monospace',88);
        label(t.ss,122,110,29,cream,400,'VT323, monospace',20);
        rail(20,133,110);break;
      case 'monolith':
        date(21,false,60);
        g.fillStyle='#fff3';g.fillRect(9,31,132,1);g.fillRect(75,34,1,112);
        label(t.hh,39,86,49,white,700,'Arial',61);label(t.mm,111,86,49,white,200,'Arial',61);
        label(t.ss,16,157,10,cream,700,'monospace');rail(30,156,107);break;
      case 'solstice': case 'gradient': case 'prism':
        date(58,id==='gradient');label(t.text,75,96,49,white,400,'Georgia',id==='solstice'?86:119);rail(47,128,56);break;
      case 'sp-sea-glass':
        date(58);label(t.hh,41,98,47,white,800,'Arial',59);label(':',75,96,42);
        label(t.mm,109,98,47,white,700,'Arial',58,true);break;
      case 'sp-lightspeed':
        date(58);for(let j=17;j>0;j--) label(t.text,75+j,96+j,40,'#0003',900,'Orbitron, Arial',130);
        label(t.text,75,96,40,white,900,'Orbitron, Arial',130);break;
      default: {
        const trip=id==='trip'||id==='ring-glow', tide=id==='tide'||id==='sp-low-tide';
        const outlined=id==='sp-glass-hive'||id==='sp-snow-globe';
        g.shadowColor='#000';g.shadowBlur=trip?9:4;
        if(id==='tide') label(t.ss,128,23,11,white,700);
        if(!trip) date(tide?65:59);
        label(t.text,75,trip?92:99,trip?51:46,white,tide?600:400,'Arial',129,outlined);
        if(!tide) rail(49,126,52);
      }
    }
    g.restore();
  }
  return {time,draw,analog};
})();
