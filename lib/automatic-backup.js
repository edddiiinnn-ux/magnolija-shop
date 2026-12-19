// Requires a dedicated private BACKUPS R2 binding. Never use public media storage.
export async function dailyBackup(env, now = new Date()) {
  if (!env.BACKUPS) throw new Error("Private BACKUPS binding missing");
  const date = now.toISOString().slice(0,10);
  const key = "database/" + date + ".json";
  const tables = ["content", "orders"];
  const snapshots = await env.DB.batch(tables.map(table => env.DB.prepare("SELECT * FROM " + table)));
  const payload = JSON.stringify({version:1,createdAt:now.toISOString(),tables:Object.fromEntries(tables.map((table,i)=>[table,snapshots[i].results]))});
  await env.BACKUPS.put(key,payload,{httpMetadata:{contentType:"application/json"}});
  return {key,bytes:new TextEncoder().encode(payload).length};
}
