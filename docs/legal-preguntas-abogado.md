# Preguntas para el abogado [REVISIÓN LEGAL]

> Preparado por el agente `legal-compliance-researcher` el 03-12-2026. **No es asesoría legal.** Las fuentes son públicas y algunas no se pudieron leer completas: hay que verificarlas.

## Contexto
GovStocks publica, en una web gratuita en beta, operaciones de congresistas (informes PTR de la Cámara de Representantes), posiciones 13F de 16 fondos y operaciones de insiders (Form 4 de la SEC). Queremos cobrar una suscripción (alertas, análisis, API) y quizá añadir el Senado.

## Preguntas
1. **5 U.S.C. § 13107(c)** prohíbe usar los informes de divulgación financiera "para cualquier fin comercial, salvo los medios de comunicación que los difunden al público general". ¿Puede GovStocks acogerse a la excepción de medios?
   - Si las operaciones siguen siendo gratis y solo se cobra por herramientas (alertas, análisis, exportaciones), ¿cambia el riesgo?
   - ¿Y con anuncios?
2. ¿Puede una **API de pago** incluir datos del Congreso, o solo datos de la SEC?
3. **Senado (efdsearch.senate.gov)**: para acceder hay que aceptar un aviso que prohíbe el uso comercial. ¿Podemos incluir el Senado en una web gratuita? ¿Y en una de pago? ¿Aceptar ese aviso de forma automática (como hace hoy `start.ps1` en el modo local) tiene consecuencias contractuales?
4. **Exclusión de editores (Investment Advisers Act, *Lowe v. SEC*)**: ¿las alertas automáticas del tipo "el congresista X compró Y" cuentan como contenido impersonal, o hay que registrarse como asesor de inversiones? ¿Dónde está el límite (por ejemplo, rankings de "mejores traders")?
5. **Textos legales**: revisar los borradores de "Not investment advice", "Terms" y "Privacy" en `web/app/about/page.tsx` (marcados [REVISIÓN LEGAL]).
6. **Datos personales**: mostramos si una operación es del cónyuge o de un hijo (dato público del informe). ¿Hay algún riesgo (privacidad, difamación por errores de lectura automática)? ¿Qué proceso de corrección debemos ofrecer?
7. **Marca**: "GovStocks". ¿Conflicto con marcas existentes (p. ej., "Government Stock Tracker")?
8. **Entidad y jurisdicción**: ¿qué tipo de sociedad conviene para operar desde fuera de EE. UU. con clientes en EE. UU.? ¿Hace falta algún registro estatal?

## Fuentes
- 5 U.S.C. § 13107: https://uscode.house.gov/ y https://www.law.cornell.edu/uscode/text/5/13107
- House Ethics Manual (acceso público a informes): https://ethics.house.gov/
- Lowe v. SEC, 472 U.S. 181 (1985): https://www.law.cornell.edu/supremecourt/text/472/181
- Términos de Yahoo API: https://legal.yahoo.com/
