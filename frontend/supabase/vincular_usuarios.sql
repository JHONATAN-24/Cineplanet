-- ============================================================
-- Vincular auth_user_id automáticamente
-- Ejecutar DESPUÉS de crear los usuarios en Authentication → Users
-- ============================================================

UPDATE usuarios
SET auth_user_id = auth_users.id
FROM auth.users AS auth_users
WHERE usuarios.correo = auth_users.email;

-- Verificar que quedó bien vinculado
SELECT
  u.nombre,
  u.correo,
  u.rol,
  u.auth_user_id,
  CASE WHEN u.auth_user_id IS NOT NULL THEN '✅ Vinculado' ELSE '❌ Sin vincular' END AS estado
FROM usuarios u
ORDER BY u.rol;
