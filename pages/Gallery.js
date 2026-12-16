import { section } from "../code/language.js";
import { catalog, source, setReference } from "../code/galleryReference.js";
import "../css/gallery.css";

const paths={
 heart:"M12 21 3.6 12.6C-2 6.6 6 0 12 6c6-6 14 0 8.4 6.6Z",
 grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
 mosaic:"M3 3h11v10H3zM17 3h4v10h-4zM3 16h6v5H3zM12 16h9v5h-9z",
 expand:"M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
 open:"M4 20 20 4M13 4h7v7M4 13v7h7",close:"M5 5l14 14M19 5 5 19",
 next:"M8 4l8 8-8 8",prev:"M16 4l-8 8 8 8",more:"M5 9l7 7 7-7",
 zoom:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6M7 10h6M10 7v6"
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const escape=s=>String(s).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const storageKey="asma:gallery:likes";
let saved=new Set(), temporary=false;
try{
  const ids=JSON.parse(localStorage.getItem(storageKey)||"[]");
  if(Array.isArray(ids))saved=new Set(ids.filter(id=>catalog.some(([k])=>k===id)));
}catch{temporary=true;}
const photos=catalog.map(([id,group],i)=>({id,group,i}));
const categories=["all","living","kitchen","bedroom","bath","exterior","details"];
function button(action,label,svg,pressed){
  return `<button type="button" data-do="${action}" title="${escape(label)}" aria-label="${escape(label)}"
    ${pressed===undefined?"":'aria-pressed="'+pressed+'"'}>${icon(svg)}</button>`;
}

class GalleryPage extends HTMLElement{
  connectedCallback(){
    this.events?.abort();
    this.events=new AbortController();
    const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:this.events.signal});
    const lang=this.lang==="fa"?"fa":"en";
    const t=section("gallery")[lang];
    const label=p=>t.pictures[p.i]||t[p.group];
    const rtl=lang==="fa";
    let filter="all",limit=11,uniform=false,items=[],selected=0,zoom=false,opening=null;
    this.innerHTML=`
      <div class="ag-top">
        <div><h1><span aria-hidden="true">✳</span> ${escape(t.title)}</h1><small>${escape(t.subtitle)}</small></div>
        <div class="ag-tools">
          ${button("favorites",t.favorites,"heart",false)}
          ${button("expand",t.expand,"expand")}
          ${button("layout",t.grid,"grid",false)}
        </div>
      </div>
      <div class="ag-filters">${categories.map(k=>`<button type="button" data-filter="${k}">${escape(t[k])}</button>`).join("")}</div>
      <p class="ag-warning" role="status" hidden>${escape(t.temporary)}</p>
      <div class="ag-tiles"></div>
      <p class="ag-empty" role="status" hidden>${escape(t.empty)}</p>
      <button class="ag-more" type="button" data-do="more">${escape(t.more)} ${icon("more")}</button>
      <dialog class="ag-dialog" aria-label="${escape(t.title)}">
        <div class="ag-toolbar">
          ${button("close",t.close,"close")}
          <bdi dir="ltr" aria-live="polite"></bdi>
          ${button("zoom",t.zoom,"zoom",false)}
          ${button("save",t.favorite,"heart",false)}
        </div>
        <div class="ag-stage"><img alt="" draggable="false"></div>
        ${button("prev",t.prev,"prev")}${button("next",t.next,"next")}
        <div class="ag-bottom"><span></span><a href="#/dashboard/studio">${escape(t.design)} ${icon("open")}</a></div>
      </dialog>`;
    const q=s=>this.querySelector(s), control=k=>q('[data-do="'+k+'"]');
    const grid=q(".ag-tiles"),dialog=q("dialog"),stage=q(".ag-stage"),image=q(".ag-stage img");
    const pressed=(el,v)=>el.setAttribute("aria-pressed",String(v));
    function paint(){
      items=photos.filter(p=>filter==="all"||(filter==="favorites"?saved.has(p.id):p.group===filter));
      for(const b of this.querySelectorAll("[data-filter]"))pressed(b,b.dataset.filter===filter);
      pressed(control("favorites"),filter==="favorites");
      control("expand").disabled=!items.length;
      control("more").hidden=items.length<=limit;
      q(".ag-empty").hidden=!!items.length;
      q(".ag-warning").hidden=!temporary;
      grid.classList.toggle("ag-uniform",uniform);
      grid.classList.toggle("ag-full",filter==="all");
      grid.innerHTML=items.slice(0,limit).map((p,i)=>`
        <div class="ag-tile" data-id="${p.id}">
          <button type="button" class="ag-open" data-open="${i}">
            <img src="${source(p.id)}" alt="${escape(label(p))}" decoding="async" ${i===0?'fetchpriority="high"':'loading="lazy"'}>
            <span>${icon("open")}</span>
          </button>
          ${button("like",t.favorite+" — "+label(p),"heart",saved.has(p.id))}
        </div>`).join("");
    }
    const render=paint.bind(this);
    function favorite(id){
      if(saved.has(id))saved.delete(id);else saved.add(id);
      try{localStorage.setItem(storageKey,JSON.stringify([...saved]));}
      catch{temporary=true;q(".ag-warning").hidden=false;}
      const b=grid.querySelector('[data-id="'+id+'"] [data-do="like"]');
      if(b)pressed(b,saved.has(id));
      pressed(control("save"),saved.has(id));
    }
    function setZoom(value){
      zoom=value;
      pressed(control("zoom"),zoom);
      stage.classList.toggle("ag-zoom",zoom);
      stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
      stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;
    }
    function show(i){
      if(!items.length)return;
      selected=(i+items.length)%items.length;
      const p=items[selected];
      image.src=source(p.id);image.alt=label(p);
      q(".ag-bottom span").textContent=label(p);
      q("bdi").textContent=(selected+1).toLocaleString(lang)+" / "+items.length.toLocaleString(lang);
      pressed(control("save"),saved.has(p.id));
      control("prev").hidden=control("next").hidden=items.length===1;
      if(!dialog.open){opening=document.activeElement;dialog.showModal();}
      setZoom(false);
    }
    on(dialog,"close",()=>{
      if(filter==="favorites"){
        const index=opening?.dataset.open;
        render();
        (index==null?control("favorites"):grid.querySelector('[data-open="'+index+'"]')||control("favorites")).focus();
      }else opening?.focus?.({preventScroll:true});
    });
    on(this,"click",e=>{
      const b=e.target.closest("button");
      if(!b)return;
      if(b.dataset.filter){filter=b.dataset.filter;limit=11;render();return;}
      if(b.dataset.open!==undefined){show(Number(b.dataset.open));return;}
      switch(b.dataset.do){
        case "favorites": filter=filter==="favorites"?"all":"favorites";limit=11;render();break;
        case "like":{
          const tile=b.closest(".ag-tile");
          const n=Number(tile.querySelector("[data-open]").dataset.open);
          favorite(tile.dataset.id);
          if(filter==="favorites"){
            render();
            (grid.children[Math.min(n,grid.children.length-1)]?.querySelector('[data-do="like"]')||control("favorites")).focus();
          }
          break;
        }
        case "layout":{
          uniform=!uniform;pressed(b,uniform);
          const mode=uniform?"mosaic":"grid";
          b.title=t[mode];b.setAttribute("aria-label",t[mode]);b.innerHTML=icon(mode);
          grid.classList.toggle("ag-uniform",uniform);break;
        }
        case "more":{
          const n=limit;limit+=8;render();
          grid.children[n]?.querySelector("button").focus({preventScroll:true});break;
        }
        case "expand":show(0);break;
        case "next":show(selected+1);break;
        case "prev":show(selected-1);break;
        case "zoom":setZoom(!zoom);break;
        case "save":favorite(items[selected].id);break;
        case "close":dialog.close();break;
      }
    });
    on(q(".ag-bottom a"),"click",()=>{setReference(items[selected].id);dialog.close();});
    on(dialog,"keydown",e=>{
      if(!zoom && ["ArrowRight","ArrowLeft"].includes(e.key)){
        e.preventDefault();show(selected+((e.key==="ArrowRight")!==rtl?1:-1));
      }
    });
    let drag;
    on(stage,"pointerdown",e=>{
      if(!zoom||e.pointerType!=="mouse")return;
      stage.setPointerCapture(e.pointerId);
      drag=[e.clientX+stage.scrollLeft,e.clientY+stage.scrollTop];
    });
    on(stage,"pointermove",e=>{
      if(!drag)return;
      stage.scrollLeft=drag[0]-e.clientX;stage.scrollTop=drag[1]-e.clientY;
    });
    on(stage,"lostpointercapture",()=>{drag=null;});
    on(image,"dblclick",()=>setZoom(!zoom));
    let start;
    on(stage,"touchstart",e=>{start=!zoom&&e.touches.length===1?e.touches[0]:null;});
    on(stage,"touchcancel",()=>{start=null;});
    on(stage,"touchend",e=>{
      if(!start||zoom)return;
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
      start=null;
      if(Math.abs(dx)>Math.max(46,Math.abs(dy)*1.5))show(selected+((dx<0)!==rtl?1:-1));
    });
    render();
  }
  disconnectedCallback(){this.events?.abort();}
}
if(!customElements.get("asma-gallery"))customElements.define("asma-gallery",GalleryPage);
export default function Gallery({lang="en"}={}){
  const locale=lang==="fa"?"fa":"en";
  if(!section("gallery")[locale]?.pictures)throw Error("Run node merge-gallery.mjs");
  return `<asma-gallery class="ag" lang="${locale}" dir="${locale==="fa"?"rtl":"ltr"}"></asma-gallery>`;
}
