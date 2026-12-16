import {readFileSync,writeFileSync,existsSync,copyFileSync} from "node:fs";
const labels={
 fa:{title:"مجله آسما",search:"جستجو در مجله",featured:"مقاله منتخب",read:"خواندن مقاله",latest:"تازه‌ترین مقاله‌ها",results:"نتایج جستجو",all:"همه",interior:"طراحی داخلی",architecture:"معماری",materials:"متریال",newsletter:"نامه‌های آسما",intro:"منتخبی از نوشته‌های معماری و طراحی داخلی را در ایمیلت بخوان.",email:"ایمیل شما",join:"عضویت",offline:"عضویت در خبرنامه هنوز فعال نشده است.",success:"درخواست عضویت ثبت شد.",failed:"ثبت درخواست انجام نشد. دوباره تلاش کن.",reset:"نمایش همه",deck:"از نور بالای میز تا فاصله‌ میان صندلی‌ها، جزئیات کوچک چطور حال‌وهوای یک خانه را تغییر می‌دهند؟"},
 en:{title:"ASMA Journal",search:"Search the journal",featured:"Editor’s pick",read:"Read article",latest:"Latest articles",results:"Search results",all:"All",interior:"Interiors",architecture:"Architecture",materials:"Materials",newsletter:"Letters from ASMA",intro:"Selected stories on architecture and interiors, delivered to your inbox.",email:"Your email",join:"Subscribe",offline:"Subscriptions are not available yet.",success:"Your subscription request was received.",failed:"Could not subscribe. Please try again.",reset:"Show all",deck:"From the light above a table to the distance between chairs, how do small details change the way a home feels?"}
};
export function merge(root=import.meta.url){
const changes=Object.entries(labels).map(([lang,copy])=>{
 const file=new URL('lang/'+lang+'.json',root);
 const old=readFileSync(file,'utf8');
 const data=JSON.parse(old.replace(/^\uFEFF/,''));
 if(!data.content?.blog || !data.ui?.blog) throw Error('Missing blog translations in '+file);
 data.content.blog.journal={...copy,...data.content.blog.journal};
 return {file,old,next:JSON.stringify(data,null,2)+'\n'};
});
for(const {file,old,next} of changes){
 if(old===next)continue;
 const backup=new URL(file.href+'.before-journal');
 if(!existsSync(backup))copyFileSync(file,backup);
 writeFileSync(file,next);
}
}
