-- Política de cancelación propia de cada inmueble. Vacío = la general de la pantalla "Tarifas".
alter table inmuebles
  add column cancel_dias    smallint check (cancel_dias between 0 and 60),     -- hasta cuántos días antes se cancela gratis
  add column cancel_noches  smallint check (cancel_noches between 0 and 30);   -- noches que se retienen después
