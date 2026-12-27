import {apiRequest,clearAccessToken} from "./api.js";
import {getClientProfile,updateClientProfile} from "./dashboardApi.js";

// This is the contract in the DUNA Postman collection. If the backend uses
// new_password/new_password_confirmation, adjust these keys after verifying
// the controller; never retry a password mutation using a different payload.
export function validatePasswordChange({current_password,password,password_confirmation}){
  if(typeof current_password!=="string"||!current_password.trim()||
    typeof password!=="string"||!password.trim()||
    typeof password_confirmation!=="string"||!password_confirmation.trim())return "required";
  if(password.length<8)return "short";
  if(password!==password_confirmation)return "mismatch";
  if(password===current_password)return "same";
  return "";
}
export function changeClientPassword(fields){
  if(validatePasswordChange(fields))throw new TypeError("Invalid password change fields.");
  // An incorrect current password may itself produce 401. Do not refresh and
  // repeat this sensitive POST automatically; the caller can check /auth/me.
  // Also allow an explicitly initiated change to settle after page navigation,
  // so a confirmed success can always terminate the original local session.
  return apiRequest("/client/change-password",{
    method:"POST",retry:false,data:{
      current_password:fields.current_password,
      password:fields.password,
      password_confirmation:fields.password_confirmation,
    },
  });
}

export async function saveAccountLocale(locale,signal){
  if(!["en","fa"].includes(locale))throw new TypeError("Invalid account language.");
  // Use the documented profile PATCH shape. Fetch current name/phone first
  // rather than sending stale or fabricated profile information.
  const profile=await getClientProfile(signal);
  signal?.throwIfAborted();
  if(!profile.name.trim())throw new TypeError("Profile name is unavailable.");
  if(profile.locale!==locale){
    await updateClientProfile({name:profile.name,phone:profile.phone,locale},signal);
  }
  return getClientProfile(signal);
}

// A one-time status notice, never a token or password and never persisted.
let passwordChangeNotice=false;
export function completePasswordChange(){
  passwordChangeNotice=true;
  // End the local session even if the user navigated while the POST was
  // pending. apiRequest checks that the session has not been superseded.
  try{history.replaceState(null,"","#/login");}
  finally{clearAccessToken();}
}
export function consumePasswordChangeNotice(){
  const shown=passwordChangeNotice;
  passwordChangeNotice=false;
  return shown;
}
