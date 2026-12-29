const KINDS=['Document','Artifact','Map','Photograph','Letter','Book','Newspaper','Record','Other'];
const ERAS=['Ancient','Medieval','Age of Exploration','Colonial','Revolutionary','Civil War','Industrial','World Wars','Modern','Other'];
const REGIONS=['North America','South America','Europe','Asia','Africa','Middle East','Oceania','Other'];
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmtSize=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
const fill=(id,l)=>{const e=$(id);if(e)e.innerHTML=l.map(i=>`<option>${i}</option>`).join('')};
document.documentElement.classList.add('js');

(function(){
  const PAGES=[['/','Home'],['/archive','Archive'],['/add','Add records'],['/about','About']];
  const p=location.pathname.replace(/\.html$/,'').replace(/\/$/,'')||'/';
  document.body.insertAdjacentHTML('afterbegin','<div id="bar"></div><nav><div class="nav"><a class="brand" href="/"><b>&#10086;</b> The History Archive</a><div class="links">'+PAGES.map(([h,t])=>`<a href="${h}" class="${h===p?'on':''}">${t}</a>`).join('')+'</div></div></nav>');
  document.body.insertAdjacentHTML('beforeend','<footer>&#10086; Records are kept in a MySQL database &#10086;</footer><button id="top" aria-label="Back to top">&uarr;</button>');
  const bar=$('bar'),nav=document.querySelector('nav'),top=$('top'),h=document.documentElement;
  top.onclick=()=>scrollTo({top:0,behavior:'smooth'});
  let tick=false;
  const on=()=>{
    const y=h.scrollTop,m=h.scrollHeight-h.clientHeight;
    bar.style.width=(m>0?y/m*100:0)+'%';
    nav.classList.toggle('stuck',y>8);
    top.classList.toggle('show',y>600);
    h.style.setProperty('--sy',y);
    tick=false;
  };
  addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(on)}},{passive:true});
  on();
})();

let io=null;
function reveal(){
  const els=document.querySelectorAll('.rv:not(.in)');
  if(!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('in'));return}
  if(!io)io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
  els.forEach(e=>io.observe(e));
}
function tag(){
  document.querySelectorAll('.panel:not(.rv)').forEach(e=>e.classList.add('rv'));
  document.querySelectorAll('.panel').forEach((e,i)=>{if(!e.classList.contains('l')&&!e.classList.contains('r'))e.classList.add(i%2?'r':'l')});
  document.querySelectorAll('.stat,.card').forEach((e,i)=>{e.classList.add('rv','z');if(!e.style.getPropertyValue('--d'))e.style.setProperty('--d',(i%3)*.15+'s')});
  document.querySelectorAll('.pill:not(.rv)').forEach((e,i)=>{e.classList.add('rv','z');e.style.setProperty('--d',(i%9)*.05+'s')});
  document.querySelectorAll('.record:not(.rv)').forEach(e=>e.classList.add('rv'));
  document.querySelectorAll('.faq details:not(.rv)').forEach((e,i)=>{e.classList.add('rv');e.style.setProperty('--d',i*.1+'s')});
  reveal();
}
tag();
let pend=false;
new MutationObserver(()=>{if(!pend){pend=true;requestAnimationFrame(()=>{pend=false;tag()})}}).observe(document.body,{childList:true,subtree:true});
