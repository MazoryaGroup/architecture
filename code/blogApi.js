import { getPublicBlogPage, getBlogCategories, getPublicBlog } from "./publicApi.js";
import { ApiError } from "./api.js";

export { getBlogCategories, getPublicBlog };
const clean=s=>String(s??"").toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\s\u200c\u064b-\u065f]/g,"");

// Preserve legacy loadBlog(lang,page,signal), with optional actual API filters.
// The Postman contract does not advertise a search parameter. Search published
// records across pages (not just the first page), then paginate the matches.
export async function loadBlog(lang,page=1,signal,{category="",q="",perPage=8}={}){
  if(!q.trim())return getPublicBlogPage(lang,{page,signal,category,perPage});
  const needle=clean(q);
  const result=[],seen=new Set();
  let next=1,last=1;
  do{
    signal?.throwIfAborted();
    const batch=await getPublicBlogPage(lang,{page:next,perPage:20,category,signal});
    if(batch.current!==next||batch.last>100)throw new ApiError("Search exceeds the available page range.",502);
    last=batch.last;
    for(const p of batch.posts){
      if(seen.has(p.slug))continue;seen.add(p.slug);
      if(clean([p.title,p.excerpt,p.author,p.category?.title].join(" ")).includes(needle))result.push(p);
    }
    next++;
  }while(next<=last);
  return {posts:result.slice((page-1)*perPage,page*perPage),current:page,last:Math.max(1,Math.ceil(result.length/perPage))};
}
