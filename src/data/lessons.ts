type LessonSeed = {
  text: string
  translation: string
  words: string[]
  chunks: string[]
  pronunciation: string
  focus: string
  tip: string
  context: string
  keywords: string[]
  variants?: string[]
}

const lesson = ({ text, translation, words, chunks, pronunciation, focus, tip, context, keywords, variants = [] }: LessonSeed) => ({
  text,
  translation,
  wordTranslations: words,
  chunks,
  pronunciation,
  tip,
  tipSpeech: tip,
  focus,
  translationVariants: [translation, ...variants],
  listeningContext: context,
  listeningKeywords: keywords,
  listeningTipSpeech: `${context} Preste atenção em ${keywords.join(' e ')}.`,
})

// Fases 4 a 33. Cada etapa possui uma expressão exclusiva e progride em complexidade.
export const additionalLessons = [
  lesson({
    text: 'Can you speak more slowly, please?', translation: 'Você pode falar mais devagar, por favor?',
    words: ['pode', 'você', 'falar', 'mais', 'devagar', 'por favor'], chunks: ['Can you speak', 'more slowly', 'please'],
    pronunciation: 'kén iu spík mór slôu-li, plíz', focus: 'more slowly', tip: 'Alongue o som de “slow” sem separar “slowly”.',
    context: 'Um pedido educado para alguém diminuir a velocidade da fala.', keywords: ['slowly', 'please'], variants: ['Pode falar mais devagar, por favor?', 'Fale mais devagar, por favor.'],
  }),
  lesson({
    text: 'What do you usually do on weekends?', translation: 'O que você costuma fazer nos fins de semana?',
    words: ['o que', 'faz', 'você', 'normalmente', 'fazer', 'nos', 'fins de semana'], chunks: ['What do you usually do', 'on weekends'],
    pronunciation: 'uót du iu iú-ju-a-li dú on uík-énds', focus: 'usually', tip: 'Fale “usually” com ritmo leve, sem marcar todas as letras.',
    context: 'Uma pergunta sobre hábitos e atividades de fim de semana.', keywords: ['usually', 'weekends'], variants: ['O que você faz nos fins de semana?', 'O que costuma fazer no fim de semana?'],
  }),
  lesson({
    text: 'I need to buy a ticket for tomorrow.', translation: 'Eu preciso comprar uma passagem para amanhã.',
    words: ['eu', 'preciso', 'de / para', 'comprar', 'uma', 'passagem', 'para', 'amanhã'], chunks: ['I need to buy', 'a ticket', 'for tomorrow'],
    pronunciation: 'ai níd tâ bái a tí-ket for tâ-mó-rôu', focus: 'a ticket', tip: 'Mantenha o “t” de “ticket” curto e claro.',
    context: 'Uma pessoa precisa comprar uma passagem para o dia seguinte.', keywords: ['ticket', 'tomorrow'], variants: ['Preciso comprar uma passagem para amanhã.', 'Eu preciso comprar um bilhete para amanhã.'],
  }),
  lesson({
    text: 'The weather is beautiful today.', translation: 'O tempo está bonito hoje.',
    words: ['o', 'tempo', 'está', 'bonito', 'hoje'], chunks: ['The weather is', 'beautiful today'],
    pronunciation: 'dhâ ué-dhâr iz biú-ti-fâl tâ-dêi', focus: 'weather', tip: 'Em “weather”, encoste a língua suavemente entre os dentes no “th”.',
    context: 'Um comentário positivo sobre o clima de hoje.', keywords: ['weather', 'beautiful', 'today'], variants: ['Hoje o tempo está bonito.', 'O clima está lindo hoje.'],
  }),
  lesson({
    text: 'How long does it take to get there?', translation: 'Quanto tempo leva para chegar lá?',
    words: ['quanto tempo', 'tempo / longo', 'faz', 'isso', 'levar', 'para', 'chegar', 'lá'], chunks: ['How long does it take', 'to get there'],
    pronunciation: 'rau lóng dâz it têik tâ guét dhér', focus: 'How long', tip: 'Una “does it” para manter o ritmo natural da pergunta.',
    context: 'Uma pergunta sobre o tempo necessário para chegar a um lugar.', keywords: ['how long', 'get there'], variants: ['Quanto demora para chegar lá?', 'Quanto tempo demora para chegar lá?'],
  }),
  lesson({
    text: 'I am looking for a quiet place to work.', translation: 'Estou procurando um lugar tranquilo para trabalhar.',
    words: ['eu', 'estou', 'procurando', 'por', 'um', 'tranquilo', 'lugar', 'para', 'trabalhar'], chunks: ['I am looking for', 'a quiet place', 'to work'],
    pronunciation: 'ai ém lú-kin for a kuái-et plêis tâ uârk', focus: 'quiet place', tip: 'Pronuncie “quiet” em duas partes: “quai-et”.',
    context: 'Uma pessoa procura um ambiente silencioso onde possa trabalhar.', keywords: ['quiet place', 'work'], variants: ['Eu procuro um lugar tranquilo para trabalhar.', 'Estou buscando um lugar silencioso para trabalhar.'],
  }),
  lesson({
    text: 'Would you mind opening the window?', translation: 'Você se importaria de abrir a janela?',
    words: ['gostaria / iria', 'você', 'se importar', 'abrindo', 'a', 'janela'], chunks: ['Would you mind', 'opening the window'],
    pronunciation: 'wudju máind ôu-pâ-nin dhâ uín-dôu', focus: 'Would you mind', tip: 'Conecte “would you” e deixe “mind” bem definido.',
    context: 'Um pedido educado para que alguém abra a janela.', keywords: ['mind', 'window'], variants: ['Poderia abrir a janela?', 'Você poderia abrir a janela?'],
  }),
  lesson({
    text: "I didn't understand the last word.", translation: 'Eu não entendi a última palavra.',
    words: ['eu', 'não', 'entendi', 'a', 'última', 'palavra'], chunks: ["I didn't understand", 'the last word'],
    pronunciation: 'ai dí-dânt ân-dâr-sténd dhâ lést uârd', focus: "didn't understand", tip: 'Não faça uma pausa entre “didn’t” e “understand”.',
    context: 'Uma pessoa informa que não compreendeu a palavra final.', keywords: ['understand', 'last word'], variants: ['Não entendi a última palavra.', 'Eu não compreendi a última palavra.'],
  }),
  lesson({
    text: 'Could you repeat that a little more slowly?', translation: 'Você poderia repetir isso um pouco mais devagar?',
    words: ['poderia', 'você', 'repetir', 'isso', 'um', 'pouco', 'mais', 'devagar'], chunks: ['Could you repeat that', 'a little more slowly'],
    pronunciation: 'cudju ri-pít dhét a lí-tâl mór slôu-li', focus: 'repeat that', tip: 'Ligue o final de “repeat” ao início de “that”.',
    context: 'Um pedido para repetir uma informação com menor velocidade.', keywords: ['repeat', 'slowly'], variants: ['Pode repetir isso mais devagar?', 'Poderia repetir um pouco mais devagar?'],
  }),
  lesson({
    text: 'We are meeting our friends after dinner.', translation: 'Vamos encontrar nossos amigos depois do jantar.',
    words: ['nós', 'estamos', 'encontrando', 'nossos', 'amigos', 'depois', 'do jantar'], chunks: ['We are meeting our friends', 'after dinner'],
    pronunciation: 'uí ar mí-tin áuâr frénds éf-târ dí-nâr', focus: 'meeting our', tip: 'Conecte “meeting our” sem interromper o fluxo.',
    context: 'Um plano para encontrar amigos após o jantar.', keywords: ['friends', 'after dinner'], variants: ['Nós vamos encontrar nossos amigos depois do jantar.', 'Encontraremos nossos amigos após o jantar.'],
  }),
  lesson({
    text: 'She has already finished her homework.', translation: 'Ela já terminou a lição de casa.',
    words: ['ela', 'tem', 'já', 'terminado', 'dela', 'lição de casa'], chunks: ['She has already finished', 'her homework'],
    pronunciation: 'shi réz ól-ré-di fí-nisht râr rôum-uârk', focus: 'already finished', tip: 'Destaque “already” e finalize “finished” com som de “t”.',
    context: 'Uma informação sobre uma tarefa que já foi concluída.', keywords: ['already', 'finished', 'homework'], variants: ['Ela já fez a lição de casa.', 'Ela já concluiu o dever de casa.'],
  }),
  lesson({
    text: 'If it rains, we will stay at home.', translation: 'Se chover, ficaremos em casa.',
    words: ['se', 'isso', 'chover', 'nós', 'vamos', 'ficar', 'em', 'casa'], chunks: ['If it rains', 'we will stay at home'],
    pronunciation: 'if it rêins, uí uâl stêi ét rôum', focus: 'If it rains', tip: 'Ligue “if it” e faça uma pausa curta depois de “rains”.',
    context: 'Um plano condicionado à possibilidade de chuva.', keywords: ['rains', 'stay at home'], variants: ['Se chover, vamos ficar em casa.', 'Caso chova, ficaremos em casa.'],
  }),
  lesson({
    text: 'What kind of music do you enjoy listening to?', translation: 'Que tipo de música você gosta de ouvir?',
    words: ['qual', 'tipo', 'de', 'música', 'faz', 'você', 'gostar', 'ouvindo', 'de'], chunks: ['What kind of music', 'do you enjoy listening to'],
    pronunciation: 'uót káind ov miú-zik du iu en-djói lí-sâ-nin tú', focus: 'kind of music', tip: 'Na fala natural, “kind of” soa como um único bloco.',
    context: 'Uma pergunta sobre preferência musical.', keywords: ['kind of music', 'enjoy'], variants: ['Qual tipo de música você gosta de ouvir?', 'De que música você gosta?'],
  }),
  lesson({
    text: 'I have never visited another country.', translation: 'Eu nunca visitei outro país.',
    words: ['eu', 'tenho', 'nunca', 'visitado', 'outro', 'país'], chunks: ['I have never visited', 'another country'],
    pronunciation: 'ai rév né-vâr ví-zi-tid a-nâ-dhâr cân-tri', focus: 'never visited', tip: 'Mantenha o ritmo entre “never” e “visited”.',
    context: 'Uma pessoa fala sobre uma experiência que nunca teve.', keywords: ['never', 'another country'], variants: ['Nunca visitei outro país.', 'Eu jamais visitei outro país.'],
  }),
  lesson({
    text: 'The train had already left when we arrived.', translation: 'O trem já tinha partido quando chegamos.',
    words: ['o', 'trem', 'tinha', 'já', 'partido', 'quando', 'nós', 'chegamos'], chunks: ['The train had already left', 'when we arrived'],
    pronunciation: 'dhâ trêin réd ól-ré-di léft uén uí a-ráivd', focus: 'already left', tip: 'Marque o final de “left” antes de continuar a frase.',
    context: 'O trem partiu antes da chegada de um grupo.', keywords: ['train', 'already left', 'arrived'], variants: ['Quando chegamos, o trem já havia partido.', 'O trem já tinha saído quando chegamos.'],
  }),
  lesson({
    text: 'Could you recommend a good restaurant nearby?', translation: 'Você poderia recomendar um bom restaurante por perto?',
    words: ['poderia', 'você', 'recomendar', 'um', 'bom', 'restaurante', 'por perto'], chunks: ['Could you recommend', 'a good restaurant nearby'],
    pronunciation: 'cudju ré-câ-ménd a gud rés-tâ-rónt nír-bái', focus: 'recommend', tip: 'Dê força à última sílaba de “recommend”.',
    context: 'Um pedido de indicação de restaurante na região.', keywords: ['recommend', 'restaurant', 'nearby'], variants: ['Pode indicar um bom restaurante por perto?', 'Você recomenda algum bom restaurante próximo?'],
  }),
  lesson({
    text: 'I wish I could speak English more confidently.', translation: 'Eu gostaria de falar inglês com mais confiança.',
    words: ['eu', 'desejo', 'eu', 'pudesse', 'falar', 'inglês', 'mais', 'confiantemente'], chunks: ['I wish I could speak English', 'more confidently'],
    pronunciation: 'ai uísh ai cud spík íng-lish mór cón-fi-dânt-li', focus: 'more confidently', tip: 'Mantenha “confidently” contínuo, com força no início.',
    context: 'Uma pessoa expressa o desejo de falar inglês com confiança.', keywords: ['speak English', 'confidently'], variants: ['Eu queria falar inglês com mais confiança.', 'Gostaria de falar inglês mais confiante.'],
  }),
  lesson({
    text: 'Even though I was tired, I continued studying.', translation: 'Embora estivesse cansado, continuei estudando.',
    words: ['mesmo', 'embora', 'eu', 'estava', 'cansado', 'eu', 'continuei', 'estudando'], chunks: ['Even though I was tired', 'I continued studying'],
    pronunciation: 'í-vân dhôu ai uâz táiârd, ai cân-tí-niud stâ-di-in', focus: 'Even though', tip: 'Una “even though” e faça uma pausa apenas depois de “tired”.',
    context: 'Alguém continuou estudando apesar do cansaço.', keywords: ['tired', 'continued studying'], variants: ['Mesmo cansado, continuei estudando.', 'Apesar de estar cansado, continuei estudando.'],
  }),
  lesson({
    text: 'The meeting has been postponed until next Monday.', translation: 'A reunião foi adiada até a próxima segunda-feira.',
    words: ['a', 'reunião', 'tem', 'sido', 'adiada', 'até', 'próxima', 'segunda-feira'], chunks: ['The meeting has been postponed', 'until next Monday'],
    pronunciation: 'dhâ mí-tin réz bin pôust-pôund ân-tíl nékst mân-dêi', focus: 'been postponed', tip: 'Destaque a segunda parte de “postponed”.',
    context: 'Um aviso de mudança na data de uma reunião.', keywords: ['meeting', 'postponed', 'Monday'], variants: ['A reunião foi adiada para a próxima segunda-feira.', 'Adiaram a reunião até segunda-feira que vem.'],
  }),
  lesson({
    text: 'Let me know if you need any help.', translation: 'Avise-me se precisar de ajuda.',
    words: ['deixe', 'me', 'saber', 'se', 'você', 'precisar', 'alguma', 'ajuda'], chunks: ['Let me know', 'if you need any help'],
    pronunciation: 'lét mi nôu if iu níd é-ni rélp', focus: 'Let me know', tip: 'Fale “let me know” como uma unidade de sentido.',
    context: 'Uma oferta amigável de ajuda.', keywords: ['let me know', 'help'], variants: ['Me avise se você precisar de ajuda.', 'Diga se precisar de alguma ajuda.'],
  }),
  lesson({
    text: 'I would rather walk than wait for the bus.', translation: 'Eu preferiria caminhar a esperar o ônibus.',
    words: ['eu', 'iria', 'preferir', 'caminhar', 'do que', 'esperar', 'por', 'o', 'ônibus'], chunks: ['I would rather walk', 'than wait for the bus'],
    pronunciation: 'ai wud rá-dhâr uók dhén uêit for dhâ bâs', focus: 'would rather', tip: 'Em “rather”, use um “th” suave entre os dentes.',
    context: 'Uma preferência por caminhar em vez de esperar o ônibus.', keywords: ['rather walk', 'wait', 'bus'], variants: ['Prefiro caminhar a esperar o ônibus.', 'Eu preferia ir andando em vez de esperar o ônibus.'],
  }),
  lesson({
    text: 'What would you do if you missed your flight?', translation: 'O que você faria se perdesse seu voo?',
    words: ['o que', 'iria', 'você', 'fazer', 'se', 'você', 'perdesse', 'seu', 'voo'], chunks: ['What would you do', 'if you missed your flight'],
    pronunciation: 'uót wudju dú if iu míst iór fláit', focus: 'What would you do', tip: 'Conecte “would you” para soar como “wudju”.',
    context: 'Uma pergunta hipotética sobre perder um voo.', keywords: ['missed', 'flight'], variants: ['O que faria se perdesse o voo?', 'O que você faria caso perdesse seu voo?'],
  }),
  lesson({
    text: 'By this time next year, I will have finished the course.', translation: 'A esta altura no próximo ano, eu terei terminado o curso.',
    words: ['por / até', 'este', 'tempo', 'próximo', 'ano', 'eu', 'terei', 'ter', 'terminado', 'o', 'curso'], chunks: ['By this time next year', 'I will have finished the course'],
    pronunciation: 'bái dhis táim nékst íar, ai uâl rév fí-nisht dhâ córs', focus: 'will have finished', tip: 'Mantenha as três palavras de “will have finished” no mesmo fluxo.',
    context: 'Uma previsão de conclusão do curso antes do próximo ano.', keywords: ['next year', 'finished', 'course'], variants: ['No próximo ano, já terei terminado o curso.', 'Até essa época no ano que vem, terei concluído o curso.'],
  }),
  lesson({
    text: 'I am getting used to speaking English every day.', translation: 'Estou me acostumando a falar inglês todos os dias.',
    words: ['eu', 'estou', 'ficando', 'acostumado', 'a', 'falando', 'inglês', 'todo', 'dia'], chunks: ['I am getting used to', 'speaking English every day'],
    pronunciation: 'ai ém gué-tin iúst tâ spí-kin íng-lish év-ri dêi', focus: 'getting used to', tip: 'O “used to” desta frase soa como “iúst tâ”.',
    context: 'Uma pessoa está criando o hábito diário de falar inglês.', keywords: ['used to', 'speaking English', 'every day'], variants: ['Estou me habituando a falar inglês diariamente.', 'Estou ficando acostumado a falar inglês todo dia.'],
  }),
  lesson({
    text: 'The more you practice, the more natural it becomes.', translation: 'Quanto mais você pratica, mais natural isso se torna.',
    words: ['quanto', 'mais', 'você', 'pratica', 'quanto', 'mais', 'natural', 'isso', 'se torna'], chunks: ['The more you practice', 'the more natural it becomes'],
    pronunciation: 'dhâ mór iu prék-tis, dhâ mór né-tchâ-râl it bi-câms', focus: 'The more', tip: 'Repita o mesmo ritmo nas duas partes iniciadas por “the more”.',
    context: 'Uma afirmação sobre como a prática torna a fala natural.', keywords: ['practice', 'natural', 'becomes'], variants: ['Quanto mais praticar, mais natural ficará.', 'A fala fica mais natural quanto mais você pratica.'],
  }),
  lesson({
    text: 'Had I known about the delay, I would have left later.', translation: 'Se eu soubesse do atraso, teria saído mais tarde.',
    words: ['tivesse', 'eu', 'sabido', 'sobre', 'o', 'atraso', 'eu', 'teria', 'ter', 'saído', 'mais tarde'], chunks: ['Had I known about the delay', 'I would have left later'],
    pronunciation: 'réd ai nôun a-báut dhâ di-lêi, ai wud rév léft lêi-târ', focus: 'would have left', tip: 'Na fala natural, “would have” fica curto e conectado.',
    context: 'Alguém diz que teria agido diferente se soubesse de um atraso.', keywords: ['known', 'delay', 'left later'], variants: ['Se tivesse sabido do atraso, eu teria saído mais tarde.', 'Eu teria saído depois se soubesse do atraso.'],
  }),
  lesson({
    text: 'I managed to explain the problem without using a translator.', translation: 'Consegui explicar o problema sem usar um tradutor.',
    words: ['eu', 'consegui', 'de / para', 'explicar', 'o', 'problema', 'sem', 'usando', 'um', 'tradutor'], chunks: ['I managed to explain the problem', 'without using a translator'],
    pronunciation: 'ai mé-nidjd tâ eks-plêin dhâ pró-blâm ui-dháut iú-zin a tréns-lêi-târ', focus: 'managed to explain', tip: 'Conecte “managed to” antes de destacar “explain”.',
    context: 'Uma conquista ao se comunicar sem ajuda de tradução.', keywords: ['explain', 'without', 'translator'], variants: ['Eu consegui explicar o problema sem tradutor.', 'Consegui explicar o problema sem usar tradução.'],
  }),
  lesson({
    text: 'No matter how difficult it seems, keep expressing your ideas.', translation: 'Não importa o quanto pareça difícil, continue expressando suas ideias.',
    words: ['não', 'importa', 'quão', 'difícil', 'isso', 'parece', 'continue', 'expressando', 'suas', 'ideias'], chunks: ['No matter how difficult it seems', 'keep expressing your ideas'],
    pronunciation: 'nôu mé-târ rau dí-fi-câlt it síms, kíp eks-pré-sin iór ai-dí-as', focus: 'keep expressing', tip: 'Dê energia ao início de “expressing” e mantenha a frase contínua.',
    context: 'Um incentivo para continuar se comunicando apesar da dificuldade.', keywords: ['difficult', 'keep expressing', 'ideas'], variants: ['Mesmo que pareça difícil, continue expressando suas ideias.', 'Por mais difícil que pareça, continue falando suas ideias.'],
  }),
  lesson({
    text: 'Being understood is more important than speaking without mistakes.', translation: 'Ser compreendido é mais importante do que falar sem erros.',
    words: ['sendo / ser', 'compreendido', 'é', 'mais', 'importante', 'do que', 'falando', 'sem', 'erros'], chunks: ['Being understood is more important', 'than speaking without mistakes'],
    pronunciation: 'bí-in ân-dâr-stúd iz mór im-pór-tânt dhén spí-kin ui-dháut mis-têiks', focus: 'Being understood', tip: 'Destaque “understood” e mantenha o contraste após “than”.',
    context: 'Uma reflexão sobre priorizar comunicação em vez de perfeição.', keywords: ['understood', 'important', 'mistakes'], variants: ['Ser entendido é mais importante que falar sem cometer erros.', 'É mais importante ser compreendido do que falar perfeitamente.'],
  }),
  lesson({
    text: 'I am ready to have a real conversation in English.', translation: 'Estou pronto para ter uma conversa real em inglês.',
    words: ['eu', 'estou', 'pronto', 'para', 'ter', 'uma', 'real', 'conversa', 'em', 'inglês'], chunks: ['I am ready', 'to have a real conversation', 'in English'],
    pronunciation: 'ai ém ré-di tâ rév a rí-al cón-vâr-sêi-shân in íng-lish', focus: 'real conversation', tip: 'Fale “conversation” com força na sílaba “sêi”.',
    context: 'A declaração final de confiança para conversar em inglês.', keywords: ['ready', 'real conversation', 'English'], variants: ['Eu estou pronto para uma conversa de verdade em inglês.', 'Estou preparado para conversar de verdade em inglês.'],
  }),
]

// Conteúdo próprio das 16 fases de escuta. As frases são curtas e diretas para
// que o aprendiz treine primeiro a compreensão, sem depender de gramática avançada.
export const listeningLessons = [
  lesson({
    text: 'Where is the station?', translation: 'Onde fica a estação?',
    words: ['onde', 'fica', 'a', 'estação'], chunks: ['Where is', 'the station'],
    pronunciation: 'uér iz dhâ stêi-shân', focus: 'the station', tip: 'Escute o nome do lugar no final.',
    context: 'Uma pergunta simples para encontrar a estação.', keywords: ['where', 'station'], variants: ['Onde está a estação?', 'Onde é a estação?'],
  }),
  lesson({
    text: 'Please speak more slowly.', translation: 'Por favor, fale mais devagar.',
    words: ['por favor', 'fale', 'mais', 'devagar'], chunks: ['Please speak', 'more slowly'],
    pronunciation: 'plíz spík mór slôu-li', focus: 'more slowly', tip: 'Perceba o pedido para diminuir a velocidade.',
    context: 'Um pedido para alguém falar mais devagar.', keywords: ['speak', 'slowly'], variants: ['Fale mais devagar, por favor.', 'Por favor, fale devagar.'],
  }),
  lesson({
    text: 'I need a ticket.', translation: 'Eu preciso de uma passagem.',
    words: ['eu', 'preciso', 'de uma', 'passagem'], chunks: ['I need', 'a ticket'],
    pronunciation: 'ai níd a tí-ket', focus: 'a ticket', tip: 'Escute o objeto que a pessoa precisa.',
    context: 'Uma pessoa diz que precisa de uma passagem.', keywords: ['need', 'ticket'], variants: ['Preciso de uma passagem.', 'Eu preciso de um bilhete.', 'Preciso de um bilhete.'],
  }),
  lesson({
    text: 'How long does it take?', translation: 'Quanto tempo demora?',
    words: ['quanto tempo', 'isso', 'demora'], chunks: ['How long', 'does it take'],
    pronunciation: 'rau lóng dâz it têik', focus: 'How long', tip: 'O início pergunta sobre duração.',
    context: 'Uma pergunta simples sobre quanto tempo algo demora.', keywords: ['how long', 'take'], variants: ['Quanto tempo leva?', 'Quanto demora?'],
  }),
  lesson({
    text: 'Please open the window.', translation: 'Por favor, abra a janela.',
    words: ['por favor', 'abra', 'a', 'janela'], chunks: ['Please open', 'the window'],
    pronunciation: 'plíz ôu-pân dhâ uín-dôu', focus: 'the window', tip: 'Escute o objeto que deve ser aberto.',
    context: 'Um pedido educado para abrir a janela.', keywords: ['open', 'window'], variants: ['Abra a janela, por favor.', 'Por favor, pode abrir a janela?'],
  }),
  lesson({
    text: 'Can you repeat that?', translation: 'Você pode repetir isso?',
    words: ['pode', 'você', 'repetir', 'isso'], chunks: ['Can you', 'repeat that'],
    pronunciation: 'kén iu ri-pít dhét', focus: 'repeat that', tip: 'Escute a ação pedida depois de “can you”.',
    context: 'Um pedido simples para repetir uma informação.', keywords: ['repeat', 'that'], variants: ['Pode repetir isso?', 'Você poderia repetir isso?'],
  }),
  lesson({
    text: 'She finished her homework.', translation: 'Ela terminou a lição de casa.',
    words: ['ela', 'terminou', 'a lição de casa'], chunks: ['She finished', 'her homework'],
    pronunciation: 'shi fí-nisht râr rôum-uârk', focus: 'her homework', tip: 'Escute qual tarefa ela terminou.',
    context: 'Uma informação simples sobre uma tarefa concluída.', keywords: ['finished', 'homework'], variants: ['Ela terminou o dever de casa.', 'Ela fez a lição de casa.', 'Ela fez o dever de casa.'],
  }),
  lesson({
    text: 'What music do you like?', translation: 'De que música você gosta?',
    words: ['qual', 'música', 'você', 'gosta'], chunks: ['What music', 'do you like'],
    pronunciation: 'uót miú-zik du iu láik', focus: 'What music', tip: 'A pergunta começa pelo tipo de coisa escolhido.',
    context: 'Uma pergunta simples sobre gosto musical.', keywords: ['music', 'like'], variants: ['Qual música você gosta?', 'Que música você gosta?', 'De qual música você gosta?'],
  }),
  lesson({
    text: 'The train already left.', translation: 'O trem já partiu.',
    words: ['o', 'trem', 'já', 'partiu'], chunks: ['The train', 'already left'],
    pronunciation: 'dhâ trêin ól-ré-di léft', focus: 'already left', tip: 'Escute o que já aconteceu com o trem.',
    context: 'Uma informação curta sobre a partida do trem.', keywords: ['train', 'left'], variants: ['O trem já saiu.', 'O trem partiu.', 'O trem foi embora.'],
  }),
  lesson({
    text: 'I want to speak English.', translation: 'Eu quero falar inglês.',
    words: ['eu', 'quero', 'falar', 'inglês'], chunks: ['I want', 'to speak English'],
    pronunciation: 'ai uónt tâ spík íng-lish', focus: 'speak English', tip: 'Escute o idioma que a pessoa quer falar.',
    context: 'Uma pessoa expressa o desejo de falar inglês.', keywords: ['want', 'speak English'], variants: ['Quero falar inglês.', 'Eu gostaria de falar inglês.'],
  }),
  lesson({
    text: 'The meeting is next Monday.', translation: 'A reunião é na próxima segunda-feira.',
    words: ['a', 'reunião', 'é', 'na próxima', 'segunda-feira'], chunks: ['The meeting is', 'next Monday'],
    pronunciation: 'dhâ mí-tin iz nékst mân-dêi', focus: 'next Monday', tip: 'Escute o dia informado no final.',
    context: 'Um aviso simples sobre o dia de uma reunião.', keywords: ['meeting', 'Monday'], variants: ['A reunião será na próxima segunda-feira.', 'A reunião é segunda-feira que vem.', 'A reunião será segunda-feira que vem.'],
  }),
  lesson({
    text: 'I prefer to walk.', translation: 'Eu prefiro caminhar.',
    words: ['eu', 'prefiro', 'caminhar'], chunks: ['I prefer', 'to walk'],
    pronunciation: 'ai pri-fâr tâ uók', focus: 'prefer to walk', tip: 'Escute a escolha feita pela pessoa.',
    context: 'Uma pessoa diz que prefere ir caminhando.', keywords: ['prefer', 'walk'], variants: ['Prefiro caminhar.', 'Eu prefiro andar.', 'Prefiro ir a pé.', 'Eu prefiro ir a pé.'],
  }),
  lesson({
    text: 'I will finish the course.', translation: 'Eu terminarei o curso.',
    words: ['eu', 'vou', 'terminar', 'o', 'curso'], chunks: ['I will finish', 'the course'],
    pronunciation: 'ai uâl fí-nish dhâ córs', focus: 'finish the course', tip: 'Escute o que a pessoa vai concluir.',
    context: 'Uma pessoa afirma que vai concluir o curso.', keywords: ['finish', 'course'], variants: ['Eu vou terminar o curso.', 'Terminarei o curso.', 'Vou concluir o curso.', 'Eu concluirei o curso.'],
  }),
  lesson({
    text: 'Practice makes English easier.', translation: 'A prática torna o inglês mais fácil.',
    words: ['a prática', 'torna', 'o inglês', 'mais fácil'], chunks: ['Practice makes', 'English easier'],
    pronunciation: 'prék-tis mêiks íng-lish í-ziâr', focus: 'English easier', tip: 'Escute o que fica mais fácil com a prática.',
    context: 'Uma frase curta sobre o benefício da prática.', keywords: ['practice', 'English', 'easier'], variants: ['Praticar torna o inglês mais fácil.', 'Com prática, o inglês fica mais fácil.', 'A prática deixa o inglês mais fácil.'],
  }),
  lesson({
    text: 'I explained the problem.', translation: 'Eu expliquei o problema.',
    words: ['eu', 'expliquei', 'o', 'problema'], chunks: ['I explained', 'the problem'],
    pronunciation: 'ai eks-plêind dhâ pró-blâm', focus: 'the problem', tip: 'Escute o que foi explicado.',
    context: 'Uma pessoa diz que explicou um problema.', keywords: ['explained', 'problem'], variants: ['Expliquei o problema.', 'Eu consegui explicar o problema.'],
  }),
  lesson({
    text: 'Speaking clearly is important.', translation: 'Falar claramente é importante.',
    words: ['falar', 'claramente', 'é', 'importante'], chunks: ['Speaking clearly', 'is important'],
    pronunciation: 'spí-kin clír-li iz im-pór-tânt', focus: 'speaking clearly', tip: 'Escute o que a frase considera importante.',
    context: 'Uma afirmação simples sobre falar com clareza.', keywords: ['speaking clearly', 'important'], variants: ['Falar com clareza é importante.', 'É importante falar claramente.', 'É importante falar com clareza.'],
  }),
]
