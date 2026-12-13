
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var cv=$("game"),ctx=cv.getContext("2d");
var W=720,H=520,LS="tousi052.high",LS_SET="tousi052.settings";
var ROW_COLORS=["#f87171","#fb923c","#facc15","#4ade80","#38bdf8","#a78bfa"];
var S=null,raf=null,lastTs=0,soundOn=true,audioCtx=null;
function beep(freq,dur){if(!soundOn)return;try{
  audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
  var o=audioCtx.createOscillator(),g=audioCtx.createGain();
  o.frequency.value=freq;o.type="square";g.gain.value=0.04;
  o.connect(g);g.connect(audioCtx.destination);o.start();g.gain.exponentialRampToValueAtTime(0.0001,audioCtx.currentTime+(dur||0.07));o.stop(audioCtx.currentTime+(dur||0.07));
}catch(e){}}
function high(){try{return parseInt(localStorage.getItem(LS)||"0",10)||0;}catch(e){return 0;}}
function buildLevel(level){
  var rows=Math.min(4+level,8),cols=10,bw=(W-40)/cols,bh=22,bricks=[];
  for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
    if(level>=3&&(r+c)%7===3)continue;               // gaps on later levels
    if(level>=5&&r===rows-1&&c%3===1)continue;
    var hp=level===1?1:(r<Math.min(level-1,3)?2:1);
    if(level>=4&&r===0)hp=3;
    bricks.push({x:20+c*bw+2,y:56+r*(bh+5),w:bw-4,h:bh,hp:hp,maxHp:hp,color:ROW_COLORS[r%ROW_COLORS.length],alive:true});
  }
  return bricks;
}
function newBall(stuck){var sp=340*parseFloat($("diff").value)*(1+(S.level-1)*0.12);
  return{x:S.paddle.x+S.paddle.w/2,y:H-52,r:8,vx:sp*0.55,vy:-sp*0.83,stuck:!!stuck};}
function reset(level,score,lives){
  S={level:level,score:score,lives:lives,playing:false,paused:false,over:false,
     paddle:{x:W/2-55,w:110,h:13,y:H-34,baseW:110,wideUntil:0},
     balls:[],bricks:buildLevel(level),powerups:[],keys:{},slowUntil:0};
  S.balls=[newBall(true)];syncHud();draw();
}
function syncHud(){$("hScore").textContent=S.score;$("hLives").textContent=S.lives;
  $("hLevel").textContent=S.level;$("hHigh").textContent=Math.max(high(),S.score);
  $("hBricks").textContent=S.bricks.filter(function(b){return b.alive;}).length;}
function showOverlay(title,text,btn){$("ovTitle").textContent=title;$("ovText").textContent=text;
  $("startBtn").textContent=btn;$("overlay").style.display="flex";}
function hideOverlay(){$("overlay").style.display="none";}
function start(){
  if(S.over||!S.playing&&S.score===0&&S.level===1&&S.balls[0].stuck){/* fresh or resume */}
  if(S.over)reset(1,0,3);
  S.playing=true;S.paused=false;hideOverlay();launch();
  if(!raf){lastTs=performance.now();raf=requestAnimationFrame(loop);}
}
function launch(){S.balls.forEach(function(b){if(b.stuck)b.stuck=false;});}
function gameOver(){
  S.over=true;S.playing=false;
  if(S.score>high()){try{localStorage.setItem(LS,String(S.score));}catch(e){}}
  syncHud();beep(160,0.35);
  showOverlay("GAME OVER","Final score: "+S.score+" on level "+S.level+". High score: "+high()+".","Play again");
}
function levelClear(){
  S.score+=250*S.level;beep(880,0.2);
  var lvl=S.level+1,score=S.score,lives=Math.min(S.lives+1,5);
  reset(lvl,score,lives);S.playing=true;hideOverlay();
  showOverlay("LEVEL "+lvl,"Level cleared! Bonus added, +1 life (max 5). Bricks are tougher and the ball is faster. Press start when ready.","Start level "+lvl);
  S.playing=false;
}
function dropPowerup(x,y){
  if(Math.random()>0.22)return;
  var types=["W","M","+","S"],t=types[Math.floor(Math.random()*types.length)];
  S.powerups.push({x:x,y:y,vy:150,type:t,r:11});
}
function applyPowerup(t){
  var now=performance.now();
  if(t==="W"){S.paddle.w=170;S.paddle.wideUntil=now+12000;}
  else if(t==="+"){S.lives=Math.min(S.lives+1,5);}
  else if(t==="S"){S.slowUntil=now+8000;S.balls.forEach(function(b){b.vx*=0.7;b.vy*=0.7;});}
  else if(t==="M"){var src=S.balls.filter(function(b){return !b.stuck;})[0]||S.balls[0];
    if(S.balls.length<4)S.balls.push({x:src.x,y:src.y,r:8,vx:-src.vx,vy:src.vy,stuck:false});}
  S.score+=50;beep(660,0.12);syncHud();
}
function step(dt){
  if(!S.playing||S.paused||S.over)return;
  var now=performance.now();
  if(S.paddle.wideUntil&&now>S.paddle.wideUntil){S.paddle.w=S.paddle.baseW;S.paddle.wideUntil=0;}
  var pv=560*dt;
  if(S.keys.left)S.paddle.x-=pv;
  if(S.keys.right)S.paddle.x+=pv;
  S.paddle.x=Math.max(0,Math.min(W-S.paddle.w,S.paddle.x));
  // powerups fall
  S.powerups=S.powerups.filter(function(p){
    p.y+=p.vy*dt;
    if(p.y+p.r>=S.paddle.y&&p.y-p.r<=S.paddle.y+S.paddle.h&&p.x>=S.paddle.x&&p.x<=S.paddle.x+S.paddle.w){applyPowerup(p.type);return false;}
    return p.y<H+20;
  });
  var lost=[];
  S.balls.forEach(function(b){
    if(b.stuck){b.x=S.paddle.x+S.paddle.w/2;b.y=S.paddle.y-b.r-2;return;}
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.x-b.r<0){b.x=b.r;b.vx=Math.abs(b.vx);beep(300,0.04);}
    if(b.x+b.r>W){b.x=W-b.r;b.vx=-Math.abs(b.vx);beep(300,0.04);}
    if(b.y-b.r<0){b.y=b.r;b.vy=Math.abs(b.vy);beep(300,0.04);}
    // paddle
    if(b.vy>0&&b.y+b.r>=S.paddle.y&&b.y-b.r<=S.paddle.y+S.paddle.h&&b.x>=S.paddle.x-b.r&&b.x<=S.paddle.x+S.paddle.w+b.r){
      var rel=(b.x-(S.paddle.x+S.paddle.w/2))/(S.paddle.w/2);rel=Math.max(-1,Math.min(1,rel));
      var sp=Math.hypot(b.vx,b.vy)*1.01,ang=rel*1.05;
      b.vx=sp*Math.sin(ang);b.vy=-Math.abs(sp*Math.cos(ang));b.y=S.paddle.y-b.r-1;beep(440,0.05);
    }
    // bricks
    for(var i=0;i<S.bricks.length;i++){var br=S.bricks[i];if(!br.alive)continue;
      if(b.x+b.r>br.x&&b.x-b.r<br.x+br.w&&b.y+b.r>br.y&&b.y-b.r<br.y+br.h){
        var overlapX=Math.min(b.x+b.r-br.x,br.x+br.w-(b.x-b.r));
        var overlapY=Math.min(b.y+b.r-br.y,br.y+br.h-(b.y-b.r));
        if(overlapX<overlapY)b.vx=(b.x<br.x+br.w/2)?-Math.abs(b.vx):Math.abs(b.vx);
        else b.vy=(b.y<br.y+br.h/2)?-Math.abs(b.vy):Math.abs(b.vy);
        br.hp--;
        if(br.hp<=0){br.alive=false;S.score+=10*br.maxHp;dropPowerup(br.x+br.w/2,br.y+br.h/2);beep(720,0.06);}
        else{S.score+=5;beep(520,0.05);}
        syncHud();break;
      }}
    if(b.y-b.r>H)lost.push(b);
  });
  if(lost.length){
    S.balls=S.balls.filter(function(b){return lost.indexOf(b)<0;});
    if(!S.balls.length){
      S.lives--;syncHud();beep(200,0.25);
      if(S.lives<=0){gameOver();return;}
      S.paddle.w=S.paddle.baseW;S.powerups=[];S.balls=[newBall(true)];
    }
  }
  if(S.bricks.every(function(b){return !b.alive;}))levelClear();
}
function draw(){
  if(!ctx)return;
  ctx.fillStyle="#02040a";ctx.fillRect(0,0,W,H);
  ctx.strokeStyle="rgba(34,211,238,0.08)";
  for(var gx=0;gx<=W;gx+=36){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,H);ctx.stroke();}
  S.bricks.forEach(function(br){if(!br.alive)return;
    ctx.globalAlpha=0.45+0.55*(br.hp/br.maxHp);ctx.fillStyle=br.color;
    ctx.beginPath();ctx.roundRect?ctx.roundRect(br.x,br.y,br.w,br.h,4):ctx.rect(br.x,br.y,br.w,br.h);ctx.fill();
    ctx.globalAlpha=1;
    if(br.maxHp>1){ctx.fillStyle="rgba(0,0,0,0.55)";ctx.font="bold 12px Arial";ctx.textAlign="center";
      ctx.fillText(br.hp,br.x+br.w/2,br.y+15);}
  });
  var puColors={W:"#4ade80",M:"#facc15","+":"#f472b6",S:"#38bdf8"};
  S.powerups.forEach(function(p){ctx.fillStyle=puColors[p.type];ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
    ctx.fillStyle="#111";ctx.font="bold 12px Arial";ctx.textAlign="center";ctx.fillText(p.type,p.x,p.y+4);});
  ctx.fillStyle="#22d3ee";ctx.beginPath();
  ctx.roundRect?ctx.roundRect(S.paddle.x,S.paddle.y,S.paddle.w,S.paddle.h,6):ctx.rect(S.paddle.x,S.paddle.y,S.paddle.w,S.paddle.h);ctx.fill();
  S.balls.forEach(function(b){ctx.fillStyle="#f8fafc";ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();});
  if(S.paused){ctx.fillStyle="rgba(226,232,240,0.9)";ctx.font="bold 34px Arial";ctx.textAlign="center";ctx.fillText("PAUSED",W/2,H/2);}
}
function loop(ts){
  raf=requestAnimationFrame(loop);
  var dt=Math.min(0.033,(ts-lastTs)/1000||0.016);lastTs=ts;
  step(dt);draw();
}
function pointerX(e){var r=cv.getBoundingClientRect();var cx=(e.touches?e.touches[0].clientX:e.clientX);
  return (cx-r.left)*(W/r.width);}
cv.addEventListener("mousemove",function(e){S.paddle.x=Math.max(0,Math.min(W-S.paddle.w,pointerX(e)-S.paddle.w/2));});
cv.addEventListener("touchmove",function(e){e.preventDefault();S.paddle.x=Math.max(0,Math.min(W-S.paddle.w,pointerX(e)-S.paddle.w/2));},{passive:false});
cv.addEventListener("click",function(){if(S.playing)launch();});
cv.addEventListener("touchstart",function(e){S.paddle.x=Math.max(0,Math.min(W-S.paddle.w,pointerX(e)-S.paddle.w/2));if(S.playing)launch();},{passive:true});
document.addEventListener("keydown",function(e){
  if(e.key==="ArrowLeft"){S.keys.left=true;e.preventDefault();}
  if(e.key==="ArrowRight"){S.keys.right=true;e.preventDefault();}
  if(e.key===" "){e.preventDefault();if(S.playing&&!S.paused)launch();else if(!S.playing)start();}
  if(e.key==="p"||e.key==="P")togglePause();
});
document.addEventListener("keyup",function(e){
  if(e.key==="ArrowLeft")S.keys.left=false;
  if(e.key==="ArrowRight")S.keys.right=false;
});
function togglePause(){if(!S.playing)return;S.paused=!S.paused;$("pauseBtn").textContent=S.paused?"Resume":"Pause";draw();}
$("startBtn").addEventListener("click",start);
$("pauseBtn").addEventListener("click",togglePause);
$("restartBtn").addEventListener("click",function(){reset(1,0,3);showOverlay("BREAKOUT","Fresh game. Clear all bricks to advance.","Start game");});
$("soundBtn").addEventListener("click",function(){soundOn=!soundOn;$("soundBtn").textContent="Sound: "+(soundOn?"on":"off");saveSettings();});
$("diff").addEventListener("change",function(){saveSettings();if(!S.playing)reset(S.level,S.score,S.lives);});
function saveSettings(){try{localStorage.setItem(LS_SET,JSON.stringify({diff:$("diff").value,sound:soundOn}));}catch(e){}}
(function init(){
  try{var s=JSON.parse(localStorage.getItem(LS_SET)||"null");
    if(s){if(s.diff)$("diff").value=s.diff;if(s.sound===false){soundOn=false;$("soundBtn").textContent="Sound: off";}}}catch(e){}
  reset(1,0,3);
})();
window.__tousi052={getState:function(){return S;},start:start,step:step,reset:reset,applyPowerup:applyPowerup,launch:launch};
})();
