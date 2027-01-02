const MALLAS = {
    ela: {
        id: "ela",
        nombre: "Ingeniería Civil Electrónica",
        urlMalla: "https://mallaspucv.github.io/ela/",
        storageKeys: ["approvedCourses_ELA", "approvedCourses_ela", "ela", "ELA"],
        practicaKeys: ["practica_aprobada_ELA", "practica_aprobada_ela"],
        practicaCourse: "EIE620",
        semesters: {
            1: [
                { code: "EIE142", name: "Introducción a la Ingeniería Eléctrica y Electrónica", prereq: [], credits: 3 },
                { code: "FIN100", name: "Desarrollo Integral y Comunicación Para Ingeniería", prereq: [], credits: 3 },
                { code: "FIS1121", name: "Introducción a la Física", prereq: [], credits: 5 },
                { code: "MAT1001", name: "Fundamentos de Matemáticas para Ingeniería", prereq: [], credits: 6 },
                { code: "IER010", name: "Antropología Cristiana", prereq: [], credits: 2 }
            ],
            2: [
                { code: "FIS1001", name: "Física Mecánica", prereq: ["MAT1001"], credits: 5 },
                { code: "MAT1002", name: "Cálculo Diferencial e Integral", prereq: ["MAT1001"], credits: 6 },
                { code: "MAT1004", name: "Álgebra Lineal", prereq: ["MAT1001"], credits: 4 },
                { code: "QUI1140", name: "Fundamentos de Química", prereq: [], credits: 4 }
            ],
            3: [
                { code: "EIE100", name: "Programación", prereq: [], credits: 4 },
                { code: "EIE211", name: "Estadística y Probabilidades Para Ingeniería", prereq: ["MAT1002"], credits: 3 },
                { code: "FIS1141", name: "Física General: Ondas y Termodinámica", prereq: ["FIS1001"], credits: 3 },
                { code: "MAT1003", name: "Cálculo en Varias Variables", prereq: ["MAT1002"], credits: 4 },
                { code: "MAT1005", name: "Ecuaciones Diferenciales", prereq: ["MAT1004"], credits: 4 },
                { code: "FOFU1", name: "Formación Fundamental 1", prereq: [], credits: 2 }
            ],
            4: [
                { code: "EIE200", name: "Programación Numérica", prereq: ["EIE100"], credits: 3 },
                { code: "EIE267", name: "Electromagnetismo", prereq: ["MAT1003"], credits: 4 },
                { code: "EIE274", name: "Laboratorio de Mediciones", prereq: ["MAT1005"], credits: 3 },
                { code: "EIE275", name: "Señales y Sistemas", prereq: ["MAT1003"], credits: 4 },
                { code: "EIE280", name: "Teoría de Circuitos 1", prereq: ["MAT1005"], credits: 4 }
            ],
            5: [
                { code: "EIE310", name: "Análisis y Procesamiento de Señales", prereq: ["EIE275"], credits: 4 },
                { code: "EIE326", name: "Teoría de Circuitos 2", prereq: ["EIE274", "EIE280"], credits: 4 },
                { code: "EIE348", name: "Sistemas Digitales", prereq: ["MAT1004"], credits: 4 },
                { code: "EIE375", name: "Modelado y Simulación de Sistemas Dinámicos", prereq: ["EIE275"], credits: 4 },
                { code: "ING9001", name: "Inglés 1", prereq: [], credits: 2 },
                { code: "FOFU2", name: "Formación Fundamental 2", prereq: [], credits: 2 }
            ],
            6: [
                { code: "EIE315", name: "Control Automático", prereq: ["EIE275"], credits: 4 },
                { code: "EIE316", name: "Fundamentos de Máquinas Eléctricas", prereq: ["EIE267"], credits: 4 },
                { code: "EIE374", name: "Circuitos Electrónicos", prereq: ["EIE280"], credits: 4 },
                { code: "EIE439", name: "Estructura de Computadores", prereq: ["EIE348"], credits: 4 },
                { code: "ING9002", name: "Inglés 2", prereq: ["ING9001"], credits: 2 },
                { code: "IER020", name: "Ética Cristiana", prereq: [], credits: 2 }
            ],
            7: [
                { code: "EIE341", name: "Laboratorio de Control", prereq: ["EIE315"], credits: 4 },
                { code: "EIE376", name: "Circuitos Electrónicos 2", prereq: ["EIE374"], credits: 4 },
                { code: "EIE430", name: "Electrónica de Potencia", prereq: ["EIE374"], credits: 4 },
                { code: "EIE434", name: "Programación 2", prereq: ["EIE439"], credits: 4 },
                { code: "ING9003", name: "Inglés 3", prereq: ["ING9002"], credits: 2 },
                { code: "FOFU3", name: "Formación Fundamental 3", prereq: [], credits: 2 }
            ],
            8: [
                { code: "EIE317", name: "Automatización Industrial", prereq: ["EIE315"], credits: 4 },
                { code: "EIE420", name: "Telecomunicaciones y Protocolos", prereq: ["EIE310"], credits: 4 },
                { code: "EIE437", name: "Laboratorio de Sistemas Electrónicos", prereq: ["EIE376"], credits: 4 },
                { code: "EIE438", name: "Aplicaciones de Conversión Electrónica", prereq: ["EIE430"], credits: 4 },
                { code: "EIE453", name: "Innovación y Emprendimiento", prereq: ["EIE275", "EIE274", "EIE267", "EIE280", "EIE200"], credits: 2 },
                { code: "ING9004", name: "Inglés 4", prereq: ["ING9003"], credits: 2 }
            ],
            9: [
                { code: "EIE303", name: "Redes de Computadores", prereq: ["EIE439"], credits: 4 },
                { code: "EIE400", name: "Ingeniería Económica y Formulación de Proyectos", prereq: ["EIE275", "EIE274", "EIE267", "EIE280", "EIE200"], credits: 4 },
                { code: "EII509", name: "Gestión y Administración", prereq: ["EIE315", "EIE439", "EIE374", "EIE316", "ING9002"], credits: 4 },
                { code: "OPT1", name: "Optativo 1", prereq: [], credits: 4 },
                { code: "OPT2", name: "Optativo 2", prereq: [], credits: 4 }
            ],
            10: [
                { code: "DER1170", name: "Legislación, Normativa Social, Laboral y Ambiental", prereq: ["EIE315", "EIE439", "EIE374", "EIE316", "ING9002"], credits: 4 },
                { code: "EIE620", name: "Seminario de Proyectos", prereq: ["EIE317", "EIE420", "EIE437", "EIE438", "ING9004", "EIE453"], credits: 8 },
                { code: "OPT3", name: "Optativo 3", prereq: [], credits: 4 },
                { code: "OPT4", name: "Optativo 4", prereq: [], credits: 4 }
            ],
            11: [
                { code: "EIE626", name: "Proyecto de Titulación", prereq: ["EIE620"], credits: 16 }
            ]
        }
    },

    eli: {
        id: "eli",
        nombre: "Ingeniería Civil Eléctrica",
        urlMalla: "https://mallaspucv.github.io/eli/",
        storageKeys: ["approvedCourses_ELI", "approvedCourses_eli", "eli", "ELI"],
        practicaKeys: ["practica_aprobada_ELI", "practica_aprobada_eli"],
        practicaCourse: "EIE630",
        semesters: {
            1: [
                { code: "EIE142", name: "Introducción a la Ingeniería Eléctrica y Electrónica", prereq: [], credits: 3 },
                { code: "FIN100", name: "Desarrollo Integral y Comunicación Para Ingeniería", prereq: [], credits: 3 },
                { code: "FIS1121", name: "Introducción a la Física", prereq: [], credits: 5 },
                { code: "MAT1001", name: "Fundamentos de Matemáticas para Ingeniería", prereq: [], credits: 6 },
                { code: "IER010", name: "Antropología Cristiana", prereq: [], credits: 2 }
            ],
            2: [
                { code: "FIS1001", name: "Física Mecánica", prereq: ["MAT1001"], credits: 5 },
                { code: "MAT1002", name: "Cálculo Diferencial e Integral", prereq: ["MAT1001"], credits: 6 },
                { code: "MAT1004", name: "Álgebra Lineal", prereq: ["MAT1001"], credits: 4 },
                { code: "QUI1140", name: "Fundamentos de Química", prereq: [], credits: 4 }
            ],
            3: [
                { code: "EIE100", name: "Programación", prereq: [], credits: 4 },
                { code: "EIE253", name: "Materiales Eléctricos", prereq: ["QUI1140"], credits: 3 },
                { code: "FIS1141", name: "Física General: Ondas y Termodinámica", prereq: ["FIS1001"], credits: 3 },
                { code: "MAT1003", name: "Cálculo en Varias Variables", prereq: ["MAT1002"], credits: 4 },
                { code: "MAT1005", name: "Ecuaciones Diferenciales", prereq: ["MAT1004"], credits: 4 },
                { code: "IER020", name: "Ética Cristiana", prereq: [], credits: 2 }
            ],
            4: [
                { code: "EIE211", name: "Estadística y Probabilidades Para Ingeniería", prereq: ["MAT1002"], credits: 3 },
                { code: "EIE267", name: "Electromagnetismo", prereq: ["MAT1003"], credits: 4 },
                { code: "EIE274", name: "Laboratorio de Mediciones", prereq: ["MAT1005"], credits: 3 },
                { code: "EIE275", name: "Señales y Sistemas", prereq: ["MAT1003"], credits: 4 },
                { code: "EIE280", name: "Teoría de Circuitos 1", prereq: ["MAT1005"], credits: 4 },
                { code: "FOFU1", name: "Formación Fundamental 1", prereq: [], credits: 2 }
            ],
            5: [
                { code: "EIE200", name: "Programación Numérica", prereq: ["EIE100"], credits: 3 },
                { code: "EIE315", name: "Control Automático", prereq: ["EIE275"], credits: 4 },
                { code: "EIE318", name: "Campos y Ondas", prereq: ["EIE267"], credits: 4 },
                { code: "EIE326", name: "Teoría de Circuitos 2", prereq: ["EIE274", "EIE280"], credits: 4 },
                { code: "ICM347", name: "Termofluidos", prereq: ["EIE253"], credits: 3 },
                { code: "ING9001", name: "Inglés 1", prereq: [], credits: 2 }
            ],
            6: [
                { code: "EIE313", name: "Optimización", prereq: ["EIE200"], credits: 4 },
                { code: "EIE346", name: "Conversión Electromecánica de la Energía", prereq: ["EIE318", "EIE326"], credits: 4 },
                { code: "EIE374", name: "Circuitos Electrónicos", prereq: ["EIE280"], credits: 4 },
                { code: "EIE400", name: "Ingeniería Económica y Formulación de Proyectos", prereq: ["EIE275", "EIE274", "EIE267", "EIE280", "EIE211"], credits: 4 },
                { code: "ING9002", name: "Inglés 2", prereq: ["ING9001"], credits: 2 },
                { code: "FOFU2", name: "Formación Fundamental 2", prereq: [], credits: 2 }
            ],
            7: [
                { code: "EIE430", name: "Electrónica de Potencia", prereq: ["EIE374"], credits: 4 },
                { code: "EIE432", name: "Máquinas Eléctricas", prereq: ["EIE346"], credits: 4 },
                { code: "EIE433", name: "Sistemas de Comunicaciones", prereq: ["EIE315"], credits: 4 },
                { code: "EIE450", name: "Sistemas Eléctricos de Potencia", prereq: ["EIE346"], credits: 4 },
                { code: "EIE453", name: "Innovación y Emprendimiento", prereq: ["EIE275", "EIE274", "EIE267", "EIE280", "EIE211"], credits: 2 },
                { code: "ING9003", name: "Inglés 3", prereq: ["ING9002"], credits: 2 }
            ],
            8: [
                { code: "EIE502", name: "Accionamiento Eléctrico", prereq: ["EIE430"], credits: 4 },
                { code: "EIE504", name: "Protecciones Eléctricas", prereq: ["EIE450"], credits: 4 },
                { code: "EIE509", name: "Laboratorio Eléctrico", prereq: ["EIE432"], credits: 4 },
                { code: "EII509", name: "Gestión y Administración", prereq: ["EIE400", "EIE346", "EIE374", "EIE313", "ING9002"], credits: 4 },
                { code: "ING9004", name: "Inglés 4", prereq: ["ING9003"], credits: 2 },
                { code: "FOFU3", name: "Formación Fundamental 3", prereq: [], credits: 2 }
            ],
            9: [
                { code: "DER1170", name: "Legislación, Normativa Social, Laboral y Ambiental", prereq: ["EIE400", "EIE346", "EIE374", "EIE313", "ING9002"], credits: 4 },
                { code: "EIE518", name: "Sistemas de Distribución", prereq: ["EIE450"], credits: 4 },
                { code: "EIE524", name: "Mercado Eléctrico", prereq: ["EIE450"], credits: 4 },
                { code: "OPT1", name: "Optativo 1", prereq: [], credits: 4 },
                { code: "OPT2", name: "Optativo 2", prereq: [], credits: 4 }
            ],
            10: [
                { code: "EIE529", name: "Producción de Energía", prereq: ["EIE509"], credits: 4 },
                { code: "EIE630", name: "Seminario de Proyectos", prereq: ["EIE504", "EIE509", "EIE502", "EII509", "ING9004"], credits: 8 },
                { code: "OPT3", name: "Optativo 3", prereq: [], credits: 4 },
                { code: "OPT4", name: "Optativo 4", prereq: [], credits: 4 }
            ],
            11: [
                { code: "EIE636", name: "Proyecto de Titulación", prereq: ["EIE630"], credits: 16 }
            ]
        }
    },

    teleco: {
        id: "teleco",
        nombre: "Ingeniería Civil en Telecomunicaciones",
        urlMalla: "https://mallaspucv.github.io/teleco/",
        storageKeys: ["approvedCourses_TELECO", "approvedCourses_teleco", "teleco", "TELECO"],
        practicaKeys: ["practica_aprobada_TELECO", "practica_aprobada_teleco"],
        practicaCourse: "EIE620",
        semesters: {
            1: [
                { code: "EIE145", name: "Introducción a la Ingeniería en Telecomunicaciones", prereq: [], credits: 3 },
                { code: "FIN100", name: "Desarrollo Integral y Comunicación Para Ingeniería", prereq: [], credits: 3 },
                { code: "FIS1121", name: "Introducción a la Física", prereq: [], credits: 5 },
                { code: "MAT1001", name: "Fundamentos de Matemáticas para Ingeniería", prereq: [], credits: 6 },
                { code: "IER010", name: "Antropología Cristiana", prereq: [], credits: 2 }
            ],
            2: [
                { code: "EIE100", name: "Programación", prereq: [], credits: 4 },
                { code: "FIS1001", name: "Física Mecánica", prereq: ["MAT1001"], credits: 5 },
                { code: "MAT1002", name: "Cálculo Diferencial e Integral", prereq: ["MAT1001"], credits: 6 },
                { code: "MAT1004", name: "Álgebra Lineal", prereq: ["MAT1001"], credits: 4 }
            ],
            3: [
                { code: "EIE200", name: "Programación Numérica", prereq: ["EIE100"], credits: 3 },
                { code: "EIE211", name: "Estadística y Probabilidades Para Ingeniería", prereq: ["MAT1002"], credits: 3 },
                { code: "FIS1141", name: "Física General: Ondas y Termodinámica", prereq: ["FIS1001"], credits: 3 },
                { code: "MAT1003", name: "Cálculo en Varias Variables", prereq: ["MAT1002"], credits: 4 },
                { code: "MAT1005", name: "Ecuaciones Diferenciales", prereq: ["MAT1004"], credits: 4 },
                { code: "FOFU1", name: "Formación Fundamental 1", prereq: [], credits: 2 }
            ],
            4: [
                { code: "EIE267", name: "Electromagnetismo", prereq: ["MAT1003"], credits: 4 },
                { code: "EIE274", name: "Laboratorio de Mediciones", prereq: ["MAT1005"], credits: 3 },
                { code: "EIE275", name: "Señales y Sistemas", prereq: ["MAT1003"], credits: 4 },
                { code: "EIE280", name: "Teoría de Circuitos 1", prereq: ["MAT1005"], credits: 4 },
                { code: "EIE348", name: "Sistemas Digitales", prereq: ["MAT1004"], credits: 4 }
            ],
            5: [
                { code: "EIE300", name: "Fundamentos de Electrónica", prereq: ["EIE280"], credits: 4 },
                { code: "EIE310", name: "Análisis y Procesamiento de Señales", prereq: ["EIE275"], credits: 4 },
                { code: "EIE320", name: "Propagación de Ondas", prereq: ["EIE267", "EIE280"], credits: 4 },
                { code: "EIE439", name: "Estructura de Computadores", prereq: ["EIE348"], credits: 4 },
                { code: "ING9001", name: "Inglés 1", prereq: [], credits: 2 },
                { code: "FOFU2", name: "Formación Fundamental 2", prereq: [], credits: 2 }
            ],
            6: [
                { code: "EIE405", name: "Antenas", prereq: ["EIE320"], credits: 4 },
                { code: "EIE420", name: "Telecomunicaciones y Protocolos", prereq: ["EIE310"], credits: 4 },
                { code: "EIE434", name: "Programación 2", prereq: ["EIE439"], credits: 4 },
                { code: "EIE437", name: "Laboratorio de Sistemas Electrónicos", prereq: ["EIE300"], credits: 4 },
                { code: "EIE453", name: "Innovación y Emprendimiento", prereq: ["EIE275", "EIE274", "EIE267", "EIE280", "EIE348"], credits: 2 },
                { code: "ING9002", name: "Inglés 2", prereq: ["ING9001"], credits: 2 }
            ],
            7: [
                { code: "EIE302", name: "Sistemas Operativos", prereq: ["EIE439"], credits: 4 },
                { code: "EIE401", name: "Sistemas Multimedia", prereq: ["EIE434", "EIE310"], credits: 4 },
                { code: "EIE402", name: "Comunicaciones Digitales", prereq: ["EIE420"], credits: 4 },
                { code: "EIE403", name: "Optoelectrónica", prereq: ["EIE300"], credits: 4 },
                { code: "ING9003", name: "Inglés 3", prereq: ["ING9002"], credits: 2 },
                { code: "FOFU3", name: "Formación Fundamental 3", prereq: [], credits: 2 }
            ],
            8: [
                { code: "EIE303", name: "Redes de Computadores", prereq: ["EIE302"], credits: 4 },
                { code: "EIE404", name: "Comunicaciones Inalámbricas", prereq: ["EIE402"], credits: 4 },
                { code: "EIE407", name: "Comunicaciones Ópticas", prereq: ["EIE402"], credits: 4 },
                { code: "EIE408", name: "Laboratorio de Telecomunicaciones", prereq: ["EIE420"], credits: 4 },
                { code: "ING9004", name: "Inglés 4", prereq: ["ING9003"], credits: 2 },
                { code: "IER020", name: "Ética Cristiana", prereq: [], credits: 2 }
            ],
            9: [
                { code: "EIE400", name: "Ingeniería Económica y Formulación de Proyectos", prereq: ["EIE275", "EIE274", "EIE267", "EIE280", "EIE348"], credits: 4 },
                { code: "EIE523", name: "Gestión de Telecomunicaciones", prereq: [], credits: 4 },
                { code: "EIE531", name: "Laboratorio de Redes", prereq: ["EIE303"], credits: 4 },
                { code: "OPT1", name: "Optativo 1", prereq: [], credits: 4 },
                { code: "OPT2", name: "Optativo 2", prereq: [], credits: 4 }
            ],
            10: [
                { code: "DER1170", name: "Legislación, Normativa Social, Laboral y Ambiental", prereq: ["EIE420", "EIE405", "EIE437", "EIE434", "EIE453"], credits: 4 },
                { code: "EIE620", name: "Seminario de Proyectos", prereq: ["EIE407", "EIE404", "EIE408", "EIE303", "ING9004"], credits: 8 },
                { code: "OPT3", name: "Optativo 3", prereq: [], credits: 4 },
                { code: "OPT4", name: "Optativo 4", prereq: [], credits: 4 }
            ],
            11: [
                { code: "EIE626", name: "Proyecto de Titulación", prereq: ["EIE620"], credits: 16 }
            ]
        }
    }
};
