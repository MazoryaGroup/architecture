// Adapter for the existing ProjectDetails design. All data is public-portfolio
// API data; translated labels are frontend UI, never required from the server.
import {getPublicProject,getPublicProjects,publicImageUrl} from "./publicApi.js";

const labels={
  en:{work:"Our work",project:"Project",overview:"Project story",client:"Client",location:"Location",area:"Area",year:"Year",status:"Status",more:"More",heading:"Projects",accent:"",description:"",button:"All projects"},
  fa:{work:"آثار ما",project:"پروژه",overview:"روایت پروژه",client:"کارفرما",location:"موقعیت",area:"مساحت",year:"سال",status:"وضعیت",more:"بیشتر",heading:"پروژه‌ها",accent:"",description:"",button:"همه پروژه‌ها"},
};
export function mediaUrl(value,_base) {
  const url=publicImageUrl(value);
  if(!url)throw new Error("Invalid media URL");
  return url;
}
export async function loadProjectDetails(slug,lang,signal){
  lang=lang==="fa"?"fa":"en";
  const project=await getPublicProject(slug,lang,signal);
  let related=project.related,relatedUnavailable=false;
  if(related===null){
    try{
      const result=await getPublicProjects(lang,{perPage:5,category:project.category?.slug||"",signal});
      related=result.items.filter(p=>p.slug!==project.slug).slice(0,4);
    }catch(e){signal?.throwIfAborted();related=[];relatedUnavailable=true;}
  }
  signal?.throwIfAborted();
  return {...project,related,relatedUnavailable,labels:labels[lang],allProjectsUrl:"#/project"};
}
