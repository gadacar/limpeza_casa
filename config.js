// ==========================================================================
//  CONFIGURAÇÃO DO SUPABASE
//  Valores do projeto Supabase (já preenchidos e testados).
//  URL e Publishable key: Supabase > Project Settings > API Keys
//
//  ⚠️  A "Publishable key" (sb_publishable_...) é PÚBLICA por natureza —
//      pode ficar aqui sem problema, pois o banco é protegido pelas
//      regras (RLS) definidas no supabase-schema.sql.
// ==========================================================================

const SUPABASE_URL = "https://mjengixwngfcbvkwldms.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_DRSIR4JcXpMORKuI0Y9A9A_LC6-dAMC";

// Nome do bucket de fotos (criado no schema). Não precisa mexer.
const BUCKET_FOTOS = "fotos-louca";

// Moradores e cômodos da casa. Edite à vontade se mudar a casa.
const PESSOAS = ["Gustavo", "Gabriel", "João"];
const COMODOS = ["Sala", "Cozinha", "Banheiro"];
