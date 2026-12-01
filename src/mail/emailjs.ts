const SERVICE_ID='service_8iwyc1z';
const TEMPLATE_ID='template_qigfafu';
const PUBLIC_KEY='Akrza-vY6mrnfLhd7';

type EmailJsMailInput={to:string;cc:string;bcc:string;subject:string;html:string;fromName:string;eventName:string;eventDate:string;eventLocation:string;contactName:string};

export async function sendEmailJsMail(mail:EmailJsMailInput):Promise<void>{
  if(!mail.to.trim())throw new Error('Vul eerst een ontvanger in.');
  if(!mail.subject.trim())throw new Error('Vul eerst een onderwerp in.');
  const response=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:SERVICE_ID,template_id:TEMPLATE_ID,user_id:PUBLIC_KEY,template_params:{to_email:mail.to.trim(),cc_email:mail.cc.trim(),bcc_email:mail.bcc.trim(),subject:mail.subject,email_html:mail.html,from_name:mail.fromName,event_name:mail.eventName,event_date:mail.eventDate,event_location:mail.eventLocation,contact_name:mail.contactName}})});
  if(!response.ok){const detail=(await response.text()).trim();throw new Error(detail||'EmailJS gaf status '+response.status+'.');}
}
