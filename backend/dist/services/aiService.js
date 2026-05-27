"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateQuestionPaper = void 0;
const genai_1 = require("@google/genai");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const API_KEY = process.env.GEMINI_API_KEY || '';
// Initialize Gemini client if key is available
let ai = null;
if (API_KEY) {
    try {
        ai = new genai_1.GoogleGenAI({ apiKey: API_KEY });
        console.log('🔌 Gemini AI Service initialized with API Key.');
    }
    catch (error) {
        console.error('❌ Failed to initialize Gemini AI Service:', error);
    }
}
else {
    console.log('⚠️ No GEMINI_API_KEY found in environment. Fallback Mock Generator will be active.');
}
const generateQuestionPaper = async (params) => {
    if (ai) {
        try {
            const prompt = buildPrompt(params);
            console.log('Sending prompt to Gemini...');
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: {
                    responseMimeType: 'application/json',
                    temperature: 0.7,
                }
            });
            const responseText = response.text;
            if (!responseText) {
                throw new Error('Received empty response from Gemini API');
            }
            console.log('Parsing Gemini API response...');
            const parsedData = JSON.parse(responseText);
            if (validateStructuredResponse(parsedData)) {
                return parsedData;
            }
            else {
                console.warn('⚠️ Gemini returned JSON, but it did not fit the expected schema. Standardizing...');
                return standardizeResponse(parsedData, params);
            }
        }
        catch (error) {
            console.error('❌ Gemini generation failed, falling back to smart Mock Generator:', error);
        }
    }
    // Fallback to high-quality dynamic mock questions
    return generateDynamicMockPaper(params);
};
exports.generateQuestionPaper = generateQuestionPaper;
const buildPrompt = (params) => {
    const { title, difficultyBalance, sectionDistribution, additionalInstructions, uploadedFileText } = params;
    let sectionsDescription = sectionDistribution.map(sec => `- Section Name: "${sec.sectionName}", Question Type: "${sec.questionType}", Questions Needed: ${sec.questionsCount}, Marks Per Question: ${sec.marksPerQuestion} marks.`).join('\n');
    return `You are an expert academic professor. Generate a formal, highly structured exam paper based on these requirements:
Topic / Title of Assessment: "${title}"
Overall Target Difficulty Balance: "${difficultyBalance}" (Must distribute questions matching this preference)
Required Section Configurations:
${sectionsDescription}

${additionalInstructions ? `Additional Custom Instructions for questions or syllabus:\n"${additionalInstructions}"` : ''}
${uploadedFileText ? `Reference Material / Syllabus extract to base questions on:\n"${uploadedFileText.substring(0, 4000)}"` : ''}

You MUST return a JSON object that exactly matches the following TypeScript structure:
{
  "sections": [
    {
      "title": "string (e.g. Section A: Multiple Choice Questions)",
      "instruction": "string (e.g. Answer all questions. Each question carries 2 marks.)",
      "questions": [
        {
          "text": "string (The complete question text. Must be realistic, intellectually sound, and formatted cleanly.)",
          "difficulty": "Easy" | "Moderate" | "Hard" (Distribute these to fit the balance of "${difficultyBalance}")",
          "marks": number (Must exactly match the marks specified for this section)
        }
      ]
    }
  ]
}

CRITICAL RULES:
1. Do not wrap in markdown code blocks like \`\`\`json. Return pure raw JSON string only.
2. The number of questions in each section MUST EXACTLY match the requested questionsCount.
3. The marks for each question in a section MUST EXACTLY match the requested marksPerQuestion.
4. Ensure the questions are premium, highly professional, educational, and free of placeholders.
5. Create distinct question lists for each section based on their Question Type (e.g., MCQ should present 4 options A, B, C, D; Short Answer should request brief explanations; Long Answer should ask for detailed proofs or essays).`;
};
const validateStructuredResponse = (obj) => {
    if (!obj || !Array.isArray(obj.sections))
        return false;
    for (const sec of obj.sections) {
        if (typeof sec.title !== 'string' || typeof sec.instruction !== 'string' || !Array.isArray(sec.questions)) {
            return false;
        }
        for (const q of sec.questions) {
            if (typeof q.text !== 'string' || !['Easy', 'Moderate', 'Hard'].includes(q.difficulty) || typeof q.marks !== 'number') {
                return false;
            }
        }
    }
    return true;
};
// If LLM returns slightly malformed JSON structure, map it back correctly
const standardizeResponse = (obj, params) => {
    const sections = [];
    const rawSections = Array.isArray(obj.sections) ? obj.sections : (Array.isArray(obj) ? obj : []);
    params.sectionDistribution.forEach((secConfig, idx) => {
        const rawSec = rawSections[idx] || {};
        const title = rawSec.title || `${secConfig.sectionName} (${secConfig.questionType})`;
        const instruction = rawSec.instruction || `Answer all questions in this section. Each carries ${secConfig.marksPerQuestion} marks.`;
        const questions = [];
        const rawQuestions = Array.isArray(rawSec.questions) ? rawSec.questions : [];
        for (let i = 0; i < secConfig.questionsCount; i++) {
            const rq = rawQuestions[i] || {};
            questions.push({
                text: rq.text || `Sample question ${i + 1} regarding ${params.title}.`,
                difficulty: (['Easy', 'Moderate', 'Hard'].includes(rq.difficulty) ? rq.difficulty : getBalancedDifficulty(i, secConfig.questionsCount, params.difficultyBalance)),
                marks: secConfig.marksPerQuestion
            });
        }
        sections.push({ title, instruction, questions });
    });
    return { sections };
};
const getBalancedDifficulty = (index, total, balance) => {
    if (balance === 'Easy')
        return 'Easy';
    if (balance === 'Hard')
        return 'Hard';
    if (balance === 'Moderate')
        return 'Moderate';
    // Balanced distribution
    if (index % 3 === 0)
        return 'Easy';
    if (index % 3 === 1)
        return 'Moderate';
    return 'Hard';
};
// Generates highly realistic and context-aware academic mock questions based on the exam title
const generateDynamicMockPaper = (params) => {
    console.log(`🤖 Generating premium dynamic mock paper for topic: "${params.title}"`);
    const t = params.title.toLowerCase();
    // Pick subject category
    let subject = 'general';
    if (t.includes('math') || t.includes('algebra') || t.includes('calculus') || t.includes('geometry') || t.includes('equation')) {
        subject = 'math';
    }
    else if (t.includes('physics') || t.includes('mechanics') || t.includes('thermo') || t.includes('relativity') || t.includes('gravity')) {
        subject = 'physics';
    }
    else if (t.includes('chem') || t.includes('organic') || t.includes('periodic') || t.includes('reaction')) {
        subject = 'chemistry';
    }
    else if (t.includes('history') || t.includes('war') || t.includes('revolution') || t.includes('civil') || t.includes('empire')) {
        subject = 'history';
    }
    else if (t.includes('code') || t.includes('js') || t.includes('react') || t.includes('python') || t.includes('web') || t.includes('database') || t.includes('server') || t.includes('algorithm') || t.includes('computer')) {
        subject = 'coding';
    }
    // Pre-compiled high-quality questions by type & subject
    const mcqs = {
        math: [
            "Evaluate the limit as x approaches 0 of sin(x)/x.\n  A) 0\n  B) 1\n  C) Infinity\n  D) Undefined",
            "Which of the following describes the eigenvalues of a symmetric real matrix?\n  A) They are always complex numbers\n  B) They are always real numbers\n  C) They are always strictly positive\n  D) They are always zero",
            "What is the derivative of e^(3x) with respect to x?\n  A) e^(3x)\n  B) 3e^(3x)\n  C) 3x * e^(3x-1)\n  D) 1/3 * e^(3x)",
            "If matrices A and B are orthogonal, then their product AB is:\n  A) Orthogonal\n  B) Symmetric\n  C) Diagonal\n  D) Skew-symmetric",
            "The value of the definite integral of x^2 from 0 to 3 is:\n  A) 3\n  B) 6\n  C) 9\n  D) 27"
        ],
        physics: [
            "Which of the following particles is the mediator of the electromagnetic force?\n  A) Gluon\n  B) Photon\n  C) W Boson\n  D) Graviton",
            "What happens to the wavelength of light as it enters a medium with a higher index of refraction?\n  A) It increases\n  B) It decreases\n  C) It remains constant\n  D) It doubles",
            "According to special relativity, as an object's speed approaches the speed of light, its relativistic mass:\n  A) Approaches zero\n  B) Approaches infinity\n  C) Remains constant\n  D) Fluctuates sinusoidally",
            "The work-energy theorem states that the net work done on an object is equal to its change in:\n  A) Potential Energy\n  B) Kinetic Energy\n  C) Momentum\n  D) Force",
            "What is the escape velocity of Earth approximately?\n  A) 9.8 km/s\n  B) 11.2 km/s\n  C) 42.1 km/s\n  D) 3.0 x 10^8 m/s"
        ],
        chemistry: [
            "Which bond exhibits the highest degree of polarity?\n  A) C-H\n  B) N-H\n  C) O-H\n  D) F-H",
            "What is the hybridization of carbon in an ethene molecule (C2H4)?\n  A) sp\n  B) sp2\n  C) sp3\n  D) dsp2",
            "Which of the following is a strong conjugate base?\n  A) Cl-\n  B) CH3COO-\n  C) NO3-\n  D) HSO4-",
            "According to Le Chatelier's principle, increasing the pressure of a gaseous reaction at equilibrium will shift it toward:\n  A) The side with more gas moles\n  B) The side with fewer gas moles\n  C) The endothermic reaction\n  D) The exothermic reaction",
            "What is the oxidation state of Chromium in K2Cr2O7?\n  A) +3\n  B) +4\n  C) +6\n  D) +7"
        ],
        history: [
            "Which treaty officially ended World War I in 1919?\n  A) Treaty of Westphalia\n  B) Treaty of Versailles\n  C) Treaty of Ghent\n  D) Treaty of Paris",
            "Who was the first emperor of the Roman Empire?\n  A) Julius Caesar\n  B) Augustus Caesar\n  C) Nero\n  D) Marcus Aurelius",
            "The storming of the Bastille, a key event in the French Revolution, occurred in which year?\n  A) 1776\n  B) 1789\n  C) 1799\n  D) 1804",
            "The Code of Hammurabi, one of the earliest written legal codes, originated in which ancient civilization?\n  A) Egypt\n  B) Babylonia\n  C) Indus Valley\n  D) Greece",
            "Which empire was ruled by Suleiman the Magnificent during its golden age?\n  A) Byzantine Empire\n  B) Ottoman Empire\n  C) Persian Empire\n  D) Mughal Empire"
        ],
        coding: [
            "Which of the following is a characteristic of a RESTful API?\n  A) Statefulness\n  B) Statelessness\n  C) Rigid XML formatting\n  D) Direct database query execution",
            "In JavaScript, what is the event loop primarily responsible for?\n  A) Executing microtasks and macrotasks asynchronously\n  B) Garbage collection\n  C) Parsing CSS rules\n  D) Allocating memory on the heap",
            "Which data structure operates on a Last-In, First-Out (LIFO) basis?\n  A) Queue\n  B) Stack\n  C) Binary Tree\n  D) Hash Map",
            "What does the acronym ACID stand for in database transactions?\n  A) Atomicity, Consistency, Isolation, Durability\n  B) Access, Control, Indexing, Delivery\n  C) Array, Collection, Instance, Directory\n  D) Algorithm, Complexity, Integrity, Dependency",
            "In React, what hook should be used to memoize the result of a computationally expensive calculation?\n  A) useEffect\n  B) useCallback\n  C) useMemo\n  D) useRef"
        ],
        general: [
            "Which of the following represents a sustainable energy resource?\n  A) Natural Gas\n  B) Photovoltaic Solar\n  C) Coal\n  D) Petroleum Liquefied Gas",
            "What is the primary driver of global ocean currents?\n  A) Lunar gravitational pull\n  B) Wind patterns and water density differences\n  C) Earth's volcanic vents\n  D) Marine biodiversity migration",
            "Which layer of the atmosphere contains the ozone layer?\n  A) Troposphere\n  B) Stratosphere\n  C) Mesosphere\n  D) Thermosphere",
            "What is the primary role of mitochondria in eukaryotic cells?\n  A) Protein synthesis\n  B) Adenosine Triphosphate (ATP) production\n  C) DNA replication\n  D) Waste elimination",
            "The economic concept of 'opportunity cost' refers to:\n  A) The monetary cost of an item\n  B) The value of the next best alternative forgone\n  C) The cost of advertising a product\n  D) The profit margin of a business"
        ]
    };
    const shortAnswers = {
        math: [
            "Explain the fundamental theorem of calculus and how it relates integration and differentiation.",
            "Define what it means for a set of vectors to be linearly independent. Provide a mathematical definition.",
            "State the conditions under which a system of linear equations has infinitely many solutions.",
            "Describe the geometric interpretation of the cross product of two 3D vectors.",
            "What is a Taylor series expansion? Explain why it is highly useful in numerical approximations."
        ],
        physics: [
            "State Newton's third law of motion and explain it using a real-world collision scenario.",
            "Describe the difference between constructive and destructive interference in waves.",
            "State the second law of thermodynamics in terms of entropy change in isolated systems.",
            "What is the photoelectric effect? Briefly summarize Albert Einstein's explanation of this phenomenon.",
            "Explain the difference between static friction and kinetic friction, highlighting which is typically greater."
        ],
        chemistry: [
            "Explain why water has an unusually high boiling point compared to other molecules of similar molecular weight.",
            "State the difference between an endothermic and an exothermic chemical reaction.",
            "Define pH in mathematical terms and explain what a buffer solution does.",
            "Describe the periodic trend of electronegativity across a period and down a group.",
            "Explain the difference between a catalyst and a reactant in a chemical system."
        ],
        history: [
            "Briefly describe two major contributing factors that led to the fall of the Western Roman Empire.",
            "Explain the historical significance of the Magna Carta signed in 1215.",
            "What was the Industrial Revolution? Mention two key technological innovations that drove it.",
            "Describe the primary objectives of the League of Nations formed after the First World War.",
            "What was the Silk Road, and how did it influence cultural exchange between Asia and Europe?"
        ],
        coding: [
            "Explain the difference between synchronous and asynchronous code execution in modern programming.",
            "What is the difference between SQL (relational) and NoSQL (non-relational) databases? When would you use each?",
            "Briefly describe how public-key cryptography (asymmetric encryption) secures communication.",
            "What are WebSockets, and how do they differ from standard HTTP polling for real-time applications?",
            "Define what a race condition is in multi-threaded software and how it can be mitigated."
        ],
        general: [
            "Explain how the greenhouse effect works to regulate the Earth's average surface temperature.",
            "Define the economic concept of inflation and mention one primary cause.",
            "What is the function of red blood cells in the human circulatory system?",
            "Describe the difference between qualitative and quantitative research methodologies.",
            "Briefly explain the theory of natural selection as proposed by Charles Darwin."
        ]
    };
    const longAnswers = {
        math: [
            "Prove the Pythagorean Theorem using algebraic or geometric methods. Show all derivation steps clearly.",
            "Derive the quadratic formula by completing the square for the general quadratic equation ax^2 + bx + c = 0.",
            "Formulate a complete proof that the square root of 2 is an irrational number using a proof by contradiction.",
            "Analyze the convergence of the infinite series sum(1/n^p) for different values of p. Detail the integral test.",
            "Given a continuous function f(x) on [a, b], prove that there exists a point c in (a, b) such that f'(c) equals the average rate of change. (Mean Value Theorem proof)."
        ],
        physics: [
            "Derive the equations of motion for a simple pendulum. Explain the small-angle approximation and find its period.",
            "Provide a detailed analysis of Maxwell's Equations. Explain how they predict the speed and propagation of electromagnetic waves.",
            "Discuss the wave-particle duality of matter. Derive the de Broglie wavelength and explain the Davisson-Germer experiment.",
            "Calculate the gravitational potential energy of a spherical mass distribution and derive the formula for gravitational escape velocity from a planet's surface.",
            "Formulate the principle of conservation of angular momentum. Explain how it governs the rotation rate of collapsing stars (neutron stars)."
        ],
        chemistry: [
            "Explain the complete molecular orbital theory of diatomic nitrogen (N2) versus diatomic oxygen (O2). Draw/describe their orbital filling and explain their magnetic properties.",
            "Discuss the thermodynamic criteria for chemical spontaneity. Derive the relation between Gibbs Free Energy change, enthalpy, entropy, and the equilibrium constant K.",
            "Describe the mechanism, reaction kinetics, and stereochemistry of SN1 versus SN2 nucleophilic substitution reactions in detail.",
            "Analyze the electrochemical cell reactions of a copper-zinc Daniell cell. Use the Nernst equation to calculate cell potential under non-standard concentrations.",
            "Detail the principles of acid-base titration. Explain the mathematical derivation of titration curves for a weak acid titrated with a strong base."
        ],
        history: [
            "Critically analyze the primary geopolitical, social, and economic causes that culminated in the outbreak of the French Revolution in 1789.",
            "Examine the profound global impacts of the printing press invention by Johannes Gutenberg in the 15th century on religious reform and scientific dissemination.",
            "Discuss the origin, execution, and long-term socio-political consequences of the American Civil War, focusing on the abolition of slavery and federal centralization.",
            "Analyze the rise of the Mongol Empire under Genghis Khan. Discuss the military strategies, administrative innovations, and the 'Pax Mongolica' cultural exchanges.",
            "Evaluate the geopolitical causes and consequences of the Cold War between 1945 and 1991, detailing the containment policy and proxy conflicts."
        ],
        coding: [
            "Design a scalable, highly available microservices architecture for an e-commerce platform. Detail your choices for data storage, message brokers, caching, and API routing.",
            "Compare and contrast the Virtual DOM reconciliation algorithm of React with the reactive compile-time compiler approach of Svelte. Analyze their performance characteristics.",
            "Describe the step-by-step mechanism of establishing an HTTPS connection via TLS 1.3. Detail the handshake, key exchange, certificate validation, and symmetric encryption phases.",
            "Analyze the time and space complexity of QuickSort, MergeSort, and HeapSort. Discuss their worst-case scenarios, stability, and in-place sorting capabilities.",
            "Detail the architecture of a real-time multiplayer gaming server. Contrast WebSockets vs WebRTC vs UDP sockets for latency, reliability, and state synchronization."
        ],
        general: [
            "Critically evaluate the ethical, social, and economic implications of widespread automation and AI deployment in the modern workforce.",
            "Discuss the mechanism of global climate change. Analyze the role of carbon feedback loops, melting permafrost, and deforestation in accelerating temperature rise.",
            "Explain the structural organization and physiological role of the human central nervous system in processing sensory inputs and coordinating muscle reflexes.",
            "Analyze the macroeconomic tools used by central banks (e.g., interest rates, reserve ratios, quantitative easing) to combat severe economic recessions.",
            "Evaluate the socio-environmental challenges of urbanization in developing nations. Discuss sustainable architecture and urban planning solutions."
        ]
    };
    const sections = [];
    params.sectionDistribution.forEach((sec, sIdx) => {
        const questions = [];
        const qType = sec.questionType.toLowerCase();
        // Select question pool based on type
        let pool = [];
        if (qType.includes('mcq') || qType.includes('choice') || qType.includes('objective')) {
            pool = mcqs[subject];
        }
        else if (qType.includes('short') || qType.includes('brief')) {
            pool = shortAnswers[subject];
        }
        else if (qType.includes('long') || qType.includes('essay') || qType.includes('detail') || qType.includes('proof')) {
            pool = longAnswers[subject];
        }
        else {
            // Fallback pool mixing
            pool = [...shortAnswers[subject], ...longAnswers[subject]];
        }
        // Generate specified number of questions
        for (let qIdx = 0; qIdx < sec.questionsCount; qIdx++) {
            const difficulty = getBalancedDifficulty(qIdx, sec.questionsCount, params.difficultyBalance);
            // Pull question from pool sequentially, wrapping if necessary
            let text = pool[qIdx % pool.length];
            // Personalize slightly with index
            if (qIdx >= pool.length) {
                text = text + ` (Part ${Math.floor(qIdx / pool.length) + 1})`;
            }
            questions.push({
                text,
                difficulty,
                marks: sec.marksPerQuestion
            });
        }
        sections.push({
            title: sec.sectionName || `Section ${String.fromCharCode(65 + sIdx)}: ${sec.questionType}`,
            instruction: `Answer all questions in this section. Each question is worth ${sec.marksPerQuestion} mark${sec.marksPerQuestion > 1 ? 's' : ''}.`,
            questions
        });
    });
    return { sections };
};
