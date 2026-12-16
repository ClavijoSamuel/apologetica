-- Cabecera de la Biblia impresa: primer y último versículo que se leen en
-- cada página.
--
-- Cada versículo deja, donde empieza, un nodo invisible (whatsit) con su
-- referencia «capítulo,versículo». Tras partir cada párrafo en líneas, las
-- líneas de texto bíblico (atributo \textobib) que empiezan a mitad de un
-- versículo reciben al principio otro nodo con la referencia del versículo
-- que continúa. Al enviar cada página a la imprenta, se recorre la página en
-- orden de lectura (columna izquierda y luego derecha) y se anotan la primera
-- y la última referencia. La cabecera usa lo anotado en la pasada anterior
-- (generar.py compila tres veces), así que dice siempre lo que de verdad
-- empieza y acaba en la página, también cuando arriba sigue un versículo de
-- la página anterior o cuando una columna entera es un recuadro.

cabecera = cabecera or {}

local GLYPH = node.id('glyph')
local HLIST = node.id('hlist')
local VLIST = node.id('vlist')
local WHATSIT = node.id('whatsit')
local USER = node.subtype('user_defined')
local ID = 7301

local attr
local actual          -- referencia del versículo en curso
local paginas = {}    -- de esta pasada: página -> {primera, última}
local previas = {}    -- de la pasada anterior

local function nodo(ref)
  local w = node.new(WHATSIT, USER)
  w.user_id = ID
  w.type = 115  -- cadena
  w.value = ref
  return w
end

local function es_ref(n)
  return n.id == WHATSIT and n.subtype == USER and n.user_id == ID
end

function cabecera.inicio(ref)
  node.write(nodo(ref))
end

-- ¿La línea es de texto bíblico y empieza con un versículo nuevo?
local function examinar(linea)
  for n in node.traverse(linea.head) do
    if es_ref(n) then return true, true end
    if n.id == GLYPH then
      return node.has_attribute(n, attr) == 1, false
    end
  end
  return false, false
end

local function lineas(head)
  for n in node.traverse_id(HLIST, head) do
    if n.head then
      local biblico, empieza = examinar(n)
      if biblico and not empieza and actual then
        n.head = node.insert_before(n.head, n.head, nodo(actual))
      end
      for m in node.traverse(n.head) do
        if es_ref(m) then actual = m.value end
      end
    end
  end
  return head
end

-- Recorre la página en orden de lectura y devuelve la primera y la última
-- referencia.
local function recorrer(head, r)
  for n in node.traverse(head) do
    if es_ref(n) then
      r[1] = r[1] or n.value
      r[2] = n.value
    elseif (n.id == HLIST or n.id == VLIST) and n.head then
      recorrer(n.head, r)
    end
  end
  return r
end

local function enviar(caja)
  local r = recorrer(caja.head, {})
  if r[1] then paginas[tex.count['c@page']] = r end
  return true
end

function cabecera.activar(a)
  attr = a
  local f = io.open(tex.jobname .. '.cab')
  if f then
    for linea in f:lines() do
      local p, a1, a2 = linea:match('^(%d+) (%S+) (%S+)$')
      if p then previas[tonumber(p)] = {a1, a2} end
    end
    f:close()
  end
  luatexbase.add_to_callback('post_linebreak_filter', lineas, 'cabecera.lineas')
  luatexbase.add_to_callback('pre_shipout_filter', enviar, 'cabecera.pagina')
end

function cabecera.guardar()
  local f = io.open(tex.jobname .. '.cab', 'w')
  local ps = {}
  for p in pairs(paginas) do ps[#ps + 1] = p end
  table.sort(ps)
  for _, p in ipairs(ps) do f:write(p, ' ', paginas[p][1], ' ', paginas[p][2], '\n') end
  f:close()
end

-- Texto de la cabecera: «7,54–60», «7,55–8,12» o «7,54».
function cabecera.rango(p)
  local r = previas[p]
  if not r then return '' end
  local c1, v1 = r[1]:match('^(.-),(.*)$')
  local c2, v2 = r[2]:match('^(.-),(.*)$')
  if r[1] == r[2] then return r[1] end
  if c1 == c2 then return c1 .. ',' .. v1 .. '–' .. v2 end
  return r[1] .. '–' .. r[2]
end

return cabecera
