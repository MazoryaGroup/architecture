import { section } from "../code/language.js";
import { getContactSettings } from "../code/siteSettingsApi.js";
import { buildContactPayload, sendContactMessage } from "../code/contactApi.js";
import "../css/contact.css";

const contact = section("contact");
const escape = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[ch]);
const statusText={
  fa:{
    loading:"در حال دریافت اطلاعات تماس…",
    unavailable:"اطلاعات تماس موقتاً در دسترس نیست. می‌توانید فرم را ارسال کنید.",
    empty:"هنوز اطلاعات تماس مستقیمی ثبت نشده است.",
    sending:"در حال ارسال درخواست…",
    success:"درخواست شما با موفقیت ثبت شد.",
    failed:"ارسال درخواست تأیید نشد. اطلاعات واردشده حفظ شده است.",
    rate:"تعداد درخواست‌ها بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید.",
    validation:"لطفاً اطلاعات مشخص‌شده را بررسی کنید.",
    name:"نام و نام خانوادگی را وارد کنید.",
    email:"آدرس ایمیل معتبر وارد کنید.",
    phone:"شماره تماس معتبر وارد کنید (حداکثر ۲۰ کاراکتر).",
    type:"نوع پروژه را انتخاب کنید.",
    budget:"محدوده بودجه را انتخاب کنید.",
    message:"پیام بیش از حد طولانی است."
  },
  en:{
    loading:"Loading contact information…",
    unavailable:"Contact information is temporarily unavailable. You can still send an inquiry.",
    empty:"Direct contact information has not been published yet.",
    sending:"Sending your inquiry…",
    success:"Your inquiry was submitted successfully.",
    failed:"Submission could not be confirmed. Your entries have been kept.",
    rate:"Too many requests. Please try again later.",
    validation:"Please check the highlighted information.",
    name:"Enter your full name.",
    email:"Enter a valid email address.",
    phone:"Enter a valid phone number (up to 20 characters).",
    type:"Select a project type.",
    budget:"Select a budget range.",
    message:"Your message is too long."
  }
};

function icon(path) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.6" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
}
const arrow = icon("M4 20 20 4M5 4h15v15");
const language=lang=>lang==="fa"?"fa":"en";

export function loading(lang){
  return `<div class="ac" role="status" dir="${lang==="fa"?"rtl":"ltr"}">${escape(statusText[language(lang)].loading)}</div>`;
}

export default async function Contact({ lang = "en", signal } = {}) {
  lang=language(lang);
  const fa = lang === "fa";
  const data = contact[lang],words=statusText[lang];
  const c = key => escape(data[key]);
  const label = key => escape(String(data[key] ?? "").replace(/\s*\*\s*$/, ""));
  const types = data.types.filter(item => item.value);
  const budgets = data.budgets.filter(item => item.value);
  const budgetTitle = escape(data.budgets[0].label);
  const typeTitle = escape(data.types[0].label);
  let info={},failed=false;
  try { info=await getContactSettings(lang,signal); }
  catch(error){if(signal?.aborted)throw error;failed=true;}
  signal?.throwIfAborted();
  const field = (key, name, type, auto) => `
    <label class="ac-field">
      <input type="${type}" name="${name}" required maxlength="${type==="tel"?20:255}" placeholder=" "
        autocomplete="${auto}" ${type === "text" ? 'pattern=".*\\S.*"' : 'dir="ltr"'} aria-describedby="ac-status">
      <span>${label(key)} *</span>
    </label>`;
  return `<duna-contact class="ac" style="display:block" lang="${lang}" dir="${fa ? "rtl" : "ltr"}">
    <section class="ac-cover">
      <div class="ac-kicker">${c("label")}</div>
      <h1>${c("title")}</h1>
      <p>${c("description")}</p>
      <button type="button" aria-controls="contact-form" data-contact-start aria-label="${c("start")}">
        ${icon("M12 3v18m-7-7 7 7 7-7")}
      </button>
    </section>
    <div class="ac-body">
      <section>
        <h2 id="ac-heading">${c("formTitle")}</h2>
        <form class="inquiry ac-form" id="contact-form" aria-labelledby="ac-heading" method="post" novalidate>
          <fieldset>
            <legend>${typeTitle}</legend>
            <div class="ac-options">
              ${types.map(({value, label}, i) => `
                <label>
                  <input type="radio" name="project-type" value="${escape(value)}" required ${i === 0 ? "checked" : ""} aria-describedby="ac-status">
                  <span>${escape(label)} ${icon("M5 12l5 5L20 7")}</span>
                </label>`).join("")}
            </div>
          </fieldset>
          <div class="ac-fields">
            ${field("name", "name", "text", "name")}
            ${field("phoneLabel", "phone", "tel", "tel")}
            ${field("emailField", "email", "email", "email")}
            <label class="ac-field ac-budget">
              <select name="budget-range" aria-label="${budgetTitle}" required aria-describedby="ac-status">
                <option value="" selected disabled>${budgetTitle} *</option>
                ${budgets.map(b => `<option value="${escape(b.value)}">${escape(b.label)}</option>`).join("")}
              </select>
              ${icon("m5 9 7 7 7-7")}
            </label>
            <label class="ac-field ac-message">
              <textarea name="message" rows="1" maxlength="4800" placeholder=" " aria-describedby="ac-status"></textarea>
              <span>${c("message")}</span>
            </label>
          </div>
          <button type="submit" class="ac-send">${c("submit")} ${arrow}</button>
          <output id="ac-status" role="status" aria-live="polite" aria-atomic="true"></output>
        </form>
      </section>
      <aside>
        <h2>${c("direct") || c("label")}</h2>
        ${info.tel?`<a href="tel:${escape(info.tel)}"><span>${c("call")}</span><bdi dir="ltr">${escape(info.phone)}</bdi>${arrow}</a>`:""}
        ${info.email?`<a href="mailto:${escape(info.email)}"><span>${c("emailLabel")}</span><bdi dir="ltr">${escape(info.email)}</bdi>${arrow}</a>`:""}
        ${info.address?`<address><span>${c("find")}</span>${escape(info.address)}</address>`:""}
        ${!info.tel&&!info.email&&!info.address?`<p role="status">${escape(failed?words.unavailable:words.empty)}</p>`:""}
        <div class="ac-mark" aria-hidden="true"></div>
      </aside>
    </div>
  </duna-contact>`;
}

const fieldKeys={name:"name",email:"email",phone:"phone","project-type":"type","budget-range":"budget",project_type:"type",budget_range:"budget",message:"message",subject:"type"};
const formField={type:"project-type",budget:"budget-range",name:"name",email:"email",phone:"phone",message:"message"};

// This public page is rendered by the existing router via innerHTML. The custom
// element owns its listeners and intercepts submit before legacy demo handlers.
class ContactView extends HTMLElement{
  connectedCallback(){
    this.events?.abort();
    this.events=new AbortController();
    this.addEventListener("submit",this,{capture:true,signal:this.events.signal});
    this.addEventListener("input",this,{signal:this.events.signal});
    this.addEventListener("change",this,{signal:this.events.signal});
  }
  disconnectedCallback(){this.events?.abort();this.request?.abort();}
  async handleEvent(event){
    const form=this.querySelector("#contact-form");
    if(!form)return;
    const output=form.querySelector("output");
    if(event.type!=="submit"){
      if(event.target?.name)for(const input of form.querySelectorAll("[aria-invalid]")){
        if(input.name===event.target.name)input.removeAttribute("aria-invalid");
      }
      if(!form.hasAttribute("aria-busy"))output.textContent="";
      return;
    }
    if(event.target!==form)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(form.hasAttribute("aria-busy"))return;
    const lang=language(this.lang),words=statusText[lang];
    const button=form.querySelector('[type="submit"]');
    const values=new FormData(form);
    const setStatus=(message,state)=>{output.textContent=message;output.dataset.state=state;};
    const clear=()=>form.querySelectorAll("[aria-invalid]").forEach(input=>input.removeAttribute("aria-invalid"));
    const validation=error=>{
      const keys=Object.keys(error?.errors??error?.payload?.errors??{});
      const fields=[...new Set(keys.map(k=>Object.hasOwn(fieldKeys,k)?fieldKeys[k]:null).filter(Boolean))];
      let first=null;
      for(const field of fields){
        const controls=[...form.elements].filter(input=>input.name===formField[field]);
        controls.forEach(input=>input.setAttribute("aria-invalid","true"));
        first??=controls.find(input=>input.checked)||controls[0];
      }
      setStatus(fields.length?fields.map(key=>words[key]).join(" "):words.validation,"error");
      first?.focus();
    };
    clear();
    let payload;
    try{
      payload=buildContactPayload({name:values.get("name"),email:values.get("email"),phone:values.get("phone"),
        type:values.get("project-type"),budget:values.get("budget-range"),message:values.get("message")},contact[lang],lang);
    }catch(error){validation(error);return;}
    const controller=new AbortController();this.request=controller;
    form.setAttribute("aria-busy","true");button.disabled=true;
    // Freeze editing during the request; otherwise success could clear new edits.
    const enabled=[...form.elements].filter(input=>!input.disabled);
    enabled.forEach(input=>input.disabled=true);
    setStatus(words.sending,"pending");
    try{
      await sendContactMessage(payload,controller.signal);
      if(controller.signal.aborted||!this.isConnected)return;
      form.reset();clear();
      setStatus(words.success,"success");
    }catch(error){
      if(controller.signal.aborted||!this.isConnected)return;
      if(error?.status===422){
        // Re-enable before focusing the first invalid field.
        enabled.forEach(input=>input.disabled=false);
        validation(error);
      }else setStatus(error?.status===429?words.rate:words.failed,"error");
    }finally{
      if(this.request===controller){
        enabled.forEach(input=>input.disabled=false);
        button.disabled=false;form.removeAttribute("aria-busy");this.request=null;
      }
    }
  }
}
if(!customElements.get("duna-contact"))customElements.define("duna-contact",ContactView);
