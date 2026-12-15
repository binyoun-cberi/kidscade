// Personal Google accounts have an isolated private class row so existing
// foreign keys, game saves and student sessions keep their original semantics.
// No class teacher or other account may be assigned to this namespace.
export const PERSONAL_PREFIX='personal:';
export const isPersonalClass=id=>typeof id==='string'&&id.startsWith(PERSONAL_PREFIX);
export const isPersonalLogin=id=>/^KC-P[A-F0-9]{24}$/.test(String(id||''));
export const studentOwner=(classCode,loginId)=>JSON.stringify([isPersonalLogin(loginId)?'personal':classCode,loginId]);

export async function createPersonalAccount(env,subject,nickname){
  const id=crypto.randomUUID();
  const compact=id.replace(/-/g,'').toUpperCase();
  const classId=PERSONAL_PREFIX+id;
  const loginId='KC-P'+compact.slice(0,24);
  const now=new Date().toISOString();
  // No usable PIN or QR credential is issued. A verified Google subject is
  // required. This random hash cannot be a deliberately selected PIN.
  const unusablePin=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  const db=env.DB;
  const results=await db.batch([
    db.prepare(`INSERT INTO kidscade_classes(id,class_code,name,created_at)
      SELECT ?,?,'개인 계정',? WHERE NOT EXISTS(SELECT 1 FROM student_google WHERE subject_hash=?)`)
      .bind(classId,'P-'+compact,now,subject),
    db.prepare(`INSERT INTO student_accounts(id,login_id,class_id,nickname,pin_hash,created_at,updated_at)
      SELECT ?,?,id,?,?,?,? FROM kidscade_classes WHERE id=?`)
      .bind(id,loginId,nickname,unusablePin,now,now,classId),
    db.prepare(`INSERT INTO student_google(subject_hash,student_id)
      SELECT ?,id FROM student_accounts WHERE id=? AND class_id=?`).bind(subject,id,classId)
  ]);
  return results[2]?.meta?.changes===1;
}
