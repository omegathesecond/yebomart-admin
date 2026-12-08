import type { CaptureRecord } from '../api/client';
export function captureStatus(c:CaptureRecord){
 if(c.approvedAt)return 'Published';
 if(c.existingProduct)return 'Already in database';
 if(c.submittedAt)return 'Awaiting review';
 if(c.reviewNote)return 'Needs changes';
 if(c.status==='FAILED')return 'Needs attention';
 if(c.status==='READY')return 'Check details';
 if(c.status==='UPLOADING')return 'Upload incomplete';
 return 'Reading photos';
}
