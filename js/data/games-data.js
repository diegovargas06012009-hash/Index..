window.CiberGamesData = {
  phishingCases: [
    {
      sender: "Premios Estudiantiles",
      address: "ganaste@premios-escolares.example",
      subject: "URGENTE: reclama tu tableta ahora",
      body: "Fuiste seleccionado sin participar. Confirma tu cuenta y tu código de verificación en los próximos 10 minutos o perderás el premio.",
      decision: "sospechoso",
      explanation: "La recompensa inesperada, la urgencia y la solicitud de un código secreto son patrones frecuentes de phishing.",
      signals: [
        { label: "Promete un premio en el que no participé", suspicious: true, explanation: "Una recompensa inesperada busca despertar emoción antes de que analices el mensaje." },
        { label: "Utiliza un dominio terminado en .example", suspicious: false, explanation: "En este laboratorio, .example indica que la dirección es ficticia; por sí solo no representa la señal educativa del caso." },
        { label: "Exige actuar en diez minutos", suspicious: true, explanation: "La presión de tiempo intenta impedir que verifiques la información." },
        { label: "Solicita un código de verificación", suspicious: true, explanation: "Los códigos de verificación son secretos y nunca deben compartirse por mensaje." }
      ]
    },
    {
      sender: "Biblioteca escolar",
      address: "biblioteca@colegio.example",
      subject: "Recordatorio: devolución del libro de ciencias",
      body: "Tu préstamo vence el viernes. Puedes devolverlo en la biblioteca o consultar el catálogo escribiendo manualmente la dirección del portal escolar. No respondas con datos personales.",
      decision: "legitimo",
      explanation: "El mensaje informa sin amenazar, ofrece un canal conocido y no solicita secretos ni pagos.",
      signals: [
        { label: "Indica una fecha concreta sin amenazar", suspicious: false, explanation: "Un recordatorio puede incluir una fecha sin utilizar miedo o presión extrema." },
        { label: "Permite verificar en un canal escolar conocido", suspicious: false, explanation: "Consultar directamente el portal o acudir a la biblioteca reduce el riesgo." },
        { label: "Aclara que no se deben responder datos personales", suspicious: false, explanation: "La indicación protege la información del estudiante." },
        { label: "Solicita pagar inmediatamente con una tarjeta", suspicious: false, explanation: "El mensaje no realiza esa solicitud." }
      ]
    },
    {
      sender: "Soporte de VideoAula",
      address: "seguridad@videoaula-soporte.example",
      subject: "Tu cuenta será cerrada hoy",
      body: "Detectamos un problema. Abre el enlace adjunto, escribe tu contraseña y envíanos una captura para evitar el cierre definitivo.",
      decision: "sospechoso",
      explanation: "Un servicio legítimo no debe pedir una contraseña ni una captura que exponga información de acceso.",
      signals: [
        { label: "Amenaza con cerrar la cuenta el mismo día", suspicious: true, explanation: "La amenaza inmediata busca provocar una respuesta impulsiva." },
        { label: "Pide escribir la contraseña desde un enlace", suspicious: true, explanation: "Debes abrir el servicio desde su aplicación o dirección conocida, nunca desde un enlace dudoso." },
        { label: "Solicita una captura con información de acceso", suspicious: true, explanation: "Una captura puede revelar contraseñas, códigos u otros datos privados." },
        { label: "Menciona que existe un problema", suspicious: false, explanation: "La frase es vaga, pero las señales decisivas son la amenaza y la solicitud de secretos." }
      ]
    },
    {
      sender: "Compañero de clase",
      address: "archivo-compartido@mensajes.example",
      subject: "Mira esta foto tuya",
      body: "No puedo explicarlo aquí. Descarga el archivo Foto.jpg.exe y desactiva la protección del navegador si aparece una advertencia.",
      decision: "sospechoso",
      explanation: "La doble extensión, el archivo ejecutable y la petición de desactivar una protección convierten el mensaje en un riesgo claro.",
      signals: [
        { label: "El archivo termina en .exe aunque dice ser una foto", suspicious: true, explanation: "Una imagen no necesita ser un programa ejecutable." },
        { label: "Pide desactivar una advertencia de seguridad", suspicious: true, explanation: "Nunca conviene desactivar protecciones para abrir un archivo inesperado." },
        { label: "El mensaje intenta despertar curiosidad", suspicious: true, explanation: "La curiosidad también puede utilizarse para acelerar una decisión insegura." },
        { label: "El asunto menciona una foto", suspicious: false, explanation: "El tema por sí solo no demuestra un ataque; debe combinarse con las otras señales." }
      ]
    }
  ],
  cyberMatch: {
    size: 6,
    tiles: [
      { id: "shield", code: "ESC", label: "Escudo", lesson: "Representa una capa de protección que reduce el impacto de una amenaza." },
      { id: "key", code: "KEY", label: "Clave única", lesson: "Una contraseña diferente para cada cuenta evita que una filtración afecte a todas." },
      { id: "mfa", code: "2FA", label: "Doble verificación", lesson: "Una segunda comprobación protege la cuenta incluso si alguien descubre la contraseña." },
      { id: "update", code: "UPD", label: "Actualización", lesson: "Actualizar corrige vulnerabilidades conocidas del sistema y las aplicaciones." },
      { id: "backup", code: "BKP", label: "Copia segura", lesson: "Una copia de seguridad permite recuperar información después de un incidente." },
      { id: "scanner", code: "SCN", label: "Escáner", lesson: "Revisar archivos ayuda a detectar contenido peligroso antes de abrirlo." }
    ],
    stages: [
      { title: "Protege tus cuentas", lesson: "Reúne claves únicas y doble verificación: juntas crean una cuenta más resistente.", targets: { key: 4, mfa: 4 } },
      { title: "Protege tu dispositivo", lesson: "Combina actualizaciones y escáneres para corregir fallos y revisar archivos.", targets: { update: 4, scanner: 4 } },
      { title: "Prepárate para incidentes", lesson: "Reúne escudos y copias seguras para reducir daños y recuperar información.", targets: { shield: 4, backup: 4 } }
    ]
  },
  runner: {
    rounds: [
      [null, { type: "hazard", label: "Enlace urgente" }, { type: "shield", label: "Verificar remitente" }],
      [{ type: "hazard", label: "Premio falso" }, null, { type: "shield", label: "Canal oficial" }],
      [{ type: "shield", label: "Pedir ayuda" }, { type: "hazard", label: "Código solicitado" }, null],
      [null, { type: "shield", label: "Revisar dominio" }, { type: "hazard", label: "Archivo .exe" }],
      [{ type: "hazard", label: "Cuenta bloqueada" }, { type: "shield", label: "Detenerse" }, null],
      [{ type: "shield", label: "No compartir claves" }, null, { type: "hazard", label: "Soporte falso" }],
      [null, { type: "hazard", label: "QR desconocido" }, { type: "shield", label: "Confirmar origen" }],
      [{ type: "hazard", label: "Oferta imposible" }, null, { type: "shield", label: "Comparar señales" }],
      [{ type: "shield", label: "Actualizar equipo" }, { type: "hazard", label: "Desactivar protección" }, null],
      [null, { type: "shield", label: "Reportar mensaje" }, { type: "hazard", label: "Amenaza inmediata" }],
      [{ type: "hazard", label: "Adjunto inesperado" }, { type: "shield", label: "Analizar antes" }, null],
      [{ type: "shield", label: "Decisión segura" }, null, { type: "hazard", label: "Contraseña pedida" }]
    ]
  },
  firewall: {
    tutorial: [
      { question: "Un mensaje contiene un enlace que imita el portal escolar. ¿Qué capa ayuda a bloquearlo?", options: ["Filtro web", "Copia de seguridad", "Brillo de pantalla"], answer: 0, explanation: "Un filtro web puede impedir el acceso a direcciones identificadas como peligrosas." },
      { question: "Un archivo inesperado intenta ejecutar software malicioso. ¿Qué defensa debe revisarlo?", options: ["Escáner antimalware", "Calendario", "Modo oscuro"], answer: 0, explanation: "El escáner analiza archivos y puede detener contenido malicioso conocido." },
      { question: "Una conexión no autorizada intenta llegar al servidor. ¿Qué control decide si puede pasar?", options: ["Regla de firewall", "Corrector ortográfico", "Reproductor multimedia"], answer: 0, explanation: "Las reglas de firewall permiten o bloquean conexiones según criterios definidos." }
    ],
    defenses: [
      { id: "filter", name: "Filtro web", short: "WEB", description: "Bloquea direcciones engañosas." },
      { id: "scanner", name: "Escáner antimalware", short: "SCAN", description: "Analiza archivos peligrosos." },
      { id: "rule", name: "Regla de firewall", short: "RULE", description: "Detiene conexiones no autorizadas." }
    ],
    channels: ["Correo", "Descargas", "Red"],
    waves: [
      [
        { name: "Enlace de inicio falso", defense: "filter", explanation: "El filtro web detuvo una dirección engañosa." },
        { name: "Adjunto ejecutable", defense: "scanner", explanation: "El escáner identificó el archivo peligroso." },
        { name: "Conexión desconocida", defense: "rule", explanation: "La regla bloqueó el intento de conexión." }
      ],
      [
        { name: "Página de premio falso", defense: "filter", explanation: "El filtro bloqueó la página reportada." },
        { name: "Documento con código malicioso", defense: "scanner", explanation: "El archivo fue analizado antes de abrirse." },
        { name: "Acceso desde un puerto no permitido", defense: "rule", explanation: "La política de red rechazó el acceso." }
      ],
      [
        { name: "Portal escolar imitado", defense: "filter", explanation: "La dirección no pertenecía al portal conocido." },
        { name: "Actualización descargada de origen dudoso", defense: "scanner", explanation: "El análisis evitó ejecutar software no confiable." },
        { name: "Exploración automática del servidor", defense: "rule", explanation: "La regla limitó conexiones que el servicio no necesita." }
      ]
    ]
  },
  terminal: {
    fileSystem: {
      type: "directory",
      children: {
        "bienvenida.txt": { type: "file", content: "LABORATORIO AUTORIZADO\nMisión: revisa la carpeta servidor y documenta la configuración insegura.\nConsejo: usa ls, cd y cat. Nunca escribas una contraseña real." },
        "documentos": { type: "directory", children: { "politica-seguridad.txt": { type: "file", content: "Las claves no deben guardarse en texto visible. Los accesos sospechosos deben verificarse y reportarse." } } },
        "servidor": {
          type: "directory",
          children: {
            "config": { type: "directory", children: { "acceso.conf": { type: "file", content: "usuario=analyst\nservidor=server-lab\nnota=ERROR: una clave de laboratorio quedó escrita en un archivo\nclave_evidencia=NODO-SEGURO-27" } } },
            "logs": { type: "directory", children: { "auth.log": { type: "file", content: "08:10 INFO inicio de servicio\n09:22 ALERTA tres intentos desde origen desconocido\n09:24 ALERTA conexión bloqueada por política\n09:30 INFO incidente enviado para revisión" } } },
            "evidencia.enc": { type: "encrypted", key: "NODO-SEGURO-27", content: "EVIDENCIA CIFRADA", decrypted: "La revisión confirma una clave expuesta. Conéctate al entorno simulado con: ssh analyst@server-lab" }
          }
        }
      }
    },
    remoteFileSystem: {
      type: "directory",
      children: {
        "README.txt": { type: "file", content: "Servidor ficticio conectado. Revisa flag.txt y entrega la bandera con submit." },
        "flag.txt": { type: "file", content: "FLAG{SECRETOS_FUERA_DEL_CODIGO}" }
      }
    },
    flag: "FLAG{SECRETOS_FUERA_DEL_CODIGO}",
    hints: [
      "Comienza con ls y luego lee bienvenida.txt con cat.",
      "Entra en servidor/config y revisa acceso.conf.",
      "Busca la palabra ALERTA dentro de servidor/logs/auth.log.",
      "Usa decrypt con evidencia.enc y la clave encontrada en acceso.conf.",
      "Ejecuta exactamente ssh analyst@server-lab; no necesitas una contraseña.",
      "Lee flag.txt y entrega su contenido con submit."
    ]
  }
};
