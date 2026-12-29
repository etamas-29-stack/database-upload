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
  document.body.insertAdjacentHTML('beforeend','<footer>&#10086; Records are kept in a MySQL database &#10086;</footer>');
  const bar=$('bar'),nav=document.querySelector('nav'),h=document.documentElement;
  const on=()=>{const m=h.scrollHeight-h.clientHeight;bar.style.width=(m>0?h.scrollTop/m*100:0)+'%';nav.classList.toggle('stuck',h.scrollTop>8)};
  addEventListener('scroll',on,{passive:true});on();
})();
function reveal(){
  const els=document.querySelectorAll('.rv:not(.in)');
  if(!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('in'));return}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
  els.forEach(e=>io.observe(e));
}
reveal();
