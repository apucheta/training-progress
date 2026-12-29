# UX review fixes
Objective: apply the 25 improvements of the design review of 2026-12-29 (`24 of 40`). Branch: `feature/ux-review` (from `main`). Delivery: `ask-on-risk`.
Test runners: `npm test -- --watch=false` (Vitest), `npm run test:db` (RLS), `npm run build`. Commits need the user's explicit OK on the exact message; publishing always comes after the commit.

## Specs
Each one keeps the number and the text shown to the user in the review.
- S1: "Anotar el peso exige desplazarse." The weight form goes to the top of the page.
- S2: "Nada confirma que se guardó".
- S3: "Una foto obliga a cargar el peso, y si ese día ya tenías uno, lo reemplaza sin avisar." The weight becomes optional and replacing one is announced before saving.
- S4: "El aviso "Falta la foto" aparece tarde y lejos de los botones para agregarla."
- S5: "Mientras sube una foto, no dice "Guardando"."
- S6: "Los campos con error no se marcan ni reciben el foco."
- S7: ""Cancelar" descarta la foto recién sacada sin preguntar."
- S8: "Con un solo peso, el gráfico es un punto suelto, y las pantallas vacías no dicen qué hacer."
- S9: ""Salir" está pegado a "Ajustes" y cierra la sesión al instante." It moves into Ajustes.
- S10: "Un objetivo aceptado no se puede quitar, y "Elegir otro" propone el mismo peso que rechazaste."
- S11: "Los entrenamientos y las fotos no se pueden editar, solo borrar."
- S12: ""Este mes" encabeza una lista con entrenamientos de todos los meses."
- S13: "El entrenamiento ya viene marcado como "Bueno", aunque no hayas opinado."
- S14: "En la comparación horizontal, el control queda fuera de la pantalla."
- S15: "La cámara muestra tu foto anterior sin pasar por el ojito."
- S16: "La cámara no tiene temporizador para sacarte una foto de cuerpo entero."
- S17: "Los bordes de los campos casi no se distinguen del fondo." At least 3:1.
- S18: "Las mitades de la comparación no dicen "Antes" y "Ahora"."
- S19: "El rango saludable del gráfico no muestra sus números."
- S20: "Lo logrado y lo pendiente se distinguen solo por el color."
- S21: "Algunos errores salen en inglés y sin botón para reintentar."
- S22: "Con teclado, se pierde el foco al abrir o cancelar formularios."
- S23: "El espacio entre los campos del formulario de fotos es desparejo."
- S24: "La pestaña activa y un botón están corridos unos píxeles."
- S25: "Los lectores de pantalla pueden no anunciar algunos avisos."
- A1 (assumption): removing a goal also removes the unachieved goals it had replaced, so no old target comes back; achieved stages stay.
- A2 (assumption): how a session felt becomes a required choice without a default.
- Constraint: app copy keeps the current rule of no accent marks. Whether visible texts should carry them is an open question for the user.
- Out of scope: applying the migration to the real project, committing, pushing and publishing need the user's OK.

## Tasks
- T1: Shared form states, notices, errors and focus. S2, S5, S6, S17, S21-S25. inline. done
- T2: Weight page, goal and chart. S1, S3, S8, S10, S19, S20. inline. done
- T3: Photos, camera and comparison. S3-S5, S7, S11, S14-S16, S18. inline. done
- T4: Training and settings. S9, S11-S13. inline. done
- T5: Browser check and independent verification (Risk item 1 and 2: deleting goals and its database permission). done

## Log
- L1 (2026-12-29): "Toda la lista"
- L2: removing goals needs `grant delete` on `weight_goals`; migration `20261229000000_remove_weight_goals.sql` must run on the real project before publishing.
- L3 (2026-12-29): each part was written test first (RED observed: 12 failures for T1-T2 plus 2 database tests, compile failures for T3-T4, 2 for the focus after saving an edition). GREEN: 152 Vitest, 11 database tests, production build, detector without findings, 0 alignment findings on the 5 pages at 390x844.
- L4: checked in the browser at 375x812, 360x640 and 1280x800, light and dark, with a simulated camera signal. Not checked: a real camera, an Android phone, a screen reader.
- L5 (2026-12-29): the independent verifier found no blockers (300,000 generated cases without differences in the achieved stages) and seven defects, all fixed with a failing test first or a style change: goals are read again before removing, a possible weight replacement is announced when the list is not available, editing keeps the unsaved session, no edition while saving, the only known weight is shown when comparing, wrong chips are marked, and the focus reaches the camera button.
- Risk: item 1 (deletes stored goals) and item 2 (new database permission).
- L6 (2026-12-29): "despues me gustaria que me haga la entrevista el impeccable para darle otro estilo a la app". A separate piece of work, to start after this one is delivered.
- L7 (2026-12-29): "Sí, las tres cosas". Commit `1b8ea0a` pushed to `main`; `grant delete` run on the real project (`authenticated` has INSERT, SELECT, DELETE and `anon` has nothing); published on Cloudflare Pages. The 48 live files match the local build and the service worker activates in a clean Chrome. Removing a goal was not tried with the real account.
- L8 (2026-12-29): "estos pasos de subir a cloudflare no lo podemos hacer via pipeline de github?". Accepted with "Sí, prepárala": `.github/workflows/deploy.yml`, on branch `feature/github-pipeline`.
