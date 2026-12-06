// ==========================================================================
// 0. CONFIGURAÇÃO SUPABASE AUTH & SESSÃO
// ==========================================================================
const SUPABASE_URL = 'https://vvrfmpzncmzvkxmhdeif.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_1ucU2mwslPbONqObEdEbQQ_ZqXvY-S4';

const sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});

let usuarioAtual = null;
let sessaoAtiva = false;
let carregandoNuvemAtivo = false;

// ==========================================================================
// 1. CONFIGURAÇÃO DAS SEÇÕES E ARMAZENAMENTO LOCAL
// ==========================================================================
const STORAGE_KEYS = {
    PASTAS: 'diario_memorias_pastas_v1',
    CONTEUDO_HISTORIA: 'diario_memorias_conteudo_',
    ITENS_LISTA: 'diario_memorias_lista_itens_v1_',
    FINANCAS: 'diario_memorias_financas_v1_',
    CALENDARIO: 'diario_memorias_calendario_v1_',
    CABELOS: 'diario_memorias_cabelos_blocos_v1_',
    CONTAS: 'diario_memorias_contas_v1',
    CONTA_ATIVA: 'diario_memorias_conta_ativa_v1',
    DADOS_PESSOAIS: 'diario_memorias_dados_pessoais_v1',
    CONFIG_APP: 'diario_memorias_config_app_v1',
    FOTO_PERFIL: 'diario_memorias_foto_perfil',
    SENHA_APP: 'diario_memorias_senha_app_v1',
    EMAIL_RECUPERACAO: 'diario_memorias_email_recuperacao'
};

const PREFIXOS_DADOS_USUARIO = [
    STORAGE_KEYS.CONTEUDO_HISTORIA,
    STORAGE_KEYS.ITENS_LISTA,
    STORAGE_KEYS.FINANCAS,
    STORAGE_KEYS.CALENDARIO,
    STORAGE_KEYS.CABELOS
];

const TELAS_PUBLICAS = new Set(['login', 'cadastro', 'recuperacao_senha']);

const CONFIG_SECOES = {
    tela_fundo_historias: {
        secaoId: 'historias',
        icone: '📝',
        descricao: 'Um cantinho especial para dar vida à imaginação, criar histórias e transformar ideias em palavras.'
    },
    tela_fundo_memorias: {
        secaoId: 'memorias',
        icone: '💭',
        descricao: 'Anote coisas importantes que você deseja lembrar e marque quando concluir.'
    },
    tela_fundo_livros: {
        secaoId: 'livros',
        icone: '📚',
        descricao: 'Organize os livros que quer ler e marque os que já finalizou.'
    },
    tela_fundo_filmes: {
        secaoId: 'filmes',
        icone: '🎬',
        descricao: 'Anote os filmes que deseja assistir e marque como visto quando terminar.'
    },
    tela_fundo_compras: {
        secaoId: 'compras',
        icone: '🛍️',
        descricao: 'Crie listas de compras, salve desejos e marque o que já adquiriu.'
    },
    tela_fundo_autocuidado: {
        secaoId: 'autocuidado',
        icone: '🌸',
        descricao: 'Metas de corpo, saúde, hábitos e rotinas voltadas ao seu bem-estar.'
    },
    tela_fundo_cabelos: {
        secaoId: 'cabelos',
        icone: '💇‍♀️',
        descricao: 'Referências de cortes, cores, penteados e anotações de cuidados.'
    },
    tela_fundo_financas: {
        secaoId: 'financas',
        icone: '💸',
        descricao: 'Controle mensal por ano: defina o salário de cada mês e organize as contas.'
    },
    tela_fundo_calendario: {
        secaoId: 'calendario',
        icone: '📅',
        descricao: 'Calendário anual separado por mês: selecione um dia e adicione seus eventos.'
    }
};

const CONFIG_PASTAS_LISTA = {
    tela_fundo_autocuidado: {
        botaoTexto: '+ Adicionar autocuidado',
        dialogTitulo: 'Novo autocuidado 🌸',
        dialogSubtitulo: 'Qual meta de corpo, saúde ou rotina você deseja adicionar?',
        placeholder: 'Ex: Beber 2L de água, Treino de 45 min...',
        vazioTexto: 'Nenhum autocuidado registrado ainda. Clique no botão abaixo para começar! 🌸'
    },
    tela_fundo_filmes: {
        botaoTexto: '+ Adicionar filme',
        dialogTitulo: 'Novo filme 🎬',
        dialogSubtitulo: 'Escreva o nome do filme que você quer assistir.',
        placeholder: 'Ex: A Viagem de Chihiro, Interestelar...',
        vazioTexto: 'Nenhum filme na lista ainda. Clique no botão abaixo para adicionar! 🍿'
    },
    tela_fundo_livros: {
        botaoTexto: '+ Adicionar livro',
        dialogTitulo: 'Novo livro 📚',
        dialogSubtitulo: 'Escreva o nome do livro que você deseja ler.',
        placeholder: 'Ex: O Pequeno Príncipe, Re:Zero Vol. 1...',
        vazioTexto: 'Nenhum livro na lista ainda. Clique no botão abaixo para adicionar! 📖'
    },
    tela_fundo_memorias: {
        botaoTexto: '+ Adicionar memória',
        dialogTitulo: 'Nova memória 💭',
        dialogSubtitulo: 'Escreva o que você deseja lembrar.',
        placeholder: 'Ex: Levar documento no cartório, Comprar presente...',
        vazioTexto: 'Nenhuma memória anotada ainda. Clique no botão abaixo para registrar! ✨'
    },
    tela_fundo_compras: {
        botaoTexto: '+ Adicionar item',
        dialogTitulo: 'Novo item de compra 🛍️',
        dialogSubtitulo: 'O que você deseja comprar?',
        placeholder: 'Ex: Hidratante facial, Creme de cabelo...',
        vazioTexto: 'Sua lista de compras está vazia. Clique no botão abaixo para adicionar! 🛒'
    }
};

function lerStorageJSON(chave, padrao) {
    try {
        const raw = localStorage.getItem(chave);
        return raw ? JSON.parse(raw) : padrao;
    } catch {
        return padrao;
    }
}

function salvarStorageJSON(chave, valor) {
    try {
        localStorage.setItem(chave, JSON.stringify(valor));
    } catch (err) {
        console.error(`Erro ao salvar em ${chave}:`, err);
    }
}

function limparDadosLocaisDaConta() {
    localStorage.removeItem(STORAGE_KEYS.PASTAS);
    localStorage.removeItem(STORAGE_KEYS.DADOS_PESSOAIS);
    localStorage.removeItem(STORAGE_KEYS.CONFIG_APP);
    localStorage.removeItem(STORAGE_KEYS.FOTO_PERFIL);

    const chavesParaRemover = [];
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && PREFIXOS_DADOS_USUARIO.some(prefixo => k.startsWith(prefixo))) {
            chavesParaRemover.push(k);
        }
    }
    chavesParaRemover.forEach(k => localStorage.removeItem(k));
    document.querySelectorAll('.painel_pastas_secao_pastas .pasta_botao').forEach(el => el.remove());
}

function comprimirImagemArquivo(file, maxLado = 720, qualidade = 0.72) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
        reader.onload = (ev) => {
            const img = new Image();
            img.onerror = () => reject(new Error('Falha ao decodificar imagem.'));
            img.onload = () => {
                let { width, height } = img;
                if (width > maxLado || height > maxLado) {
                    if (width >= height) {
                        height = Math.round((height * maxLado) / width);
                        width = maxLado;
                    } else {
                        width = Math.round((width * maxLado) / height);
                        height = maxLado;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', qualidade));
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// ==========================================================================
// 2. NAVEGAÇÃO CENTRAL ENTRE TELAS
// ==========================================================================
const todasAsTelas = document.querySelectorAll('.tela:not(.modelo_pasta)');

window.AbrirSecao = function (nomeSecao) {
    const emRecuperacaoPorLink = window.location.hash.includes('type=recovery');

    if (!sessaoAtiva && !TELAS_PUBLICAS.has(nomeSecao) && !emRecuperacaoPorLink) {
        nomeSecao = 'login';
    }

    if (nomeSecao === 'dados_pessoais') {
        preencherCamposDadosPessoais();
    }

    todasAsTelas.forEach(tela => {
        tela.classList.remove('tela_ativa');
        tela.style.display = 'none';
    });

    const alvo = document.getElementById(nomeSecao);
    if (alvo) {
        alvo.style.display = '';
        alvo.classList.add('tela_ativa');
    }

    if (nomeSecao === 'perfil') {
        aplicarDadosNoPainelEsquerdoPerfil(obterDadosPessoaisSalvos());
    }
};

// ==========================================================================
// 3. CRIAÇÃO, EXCLUSÃO (PRESSÃO LONGA) E ABERTURA DE PASTAS
// ==========================================================================
let secaoAtualPasta = '';
let pastaAbertaAtual = null;
let pastaPendenteExclusao = null;

const dialogCriarPasta = document.getElementById('dialog_criar_pasta');
const inputNomePasta = document.getElementById('nome_nova_pasta');
const dialogExcluirPasta = document.getElementById('dialog_excluir_pasta');
const textoNomePastaExcluir = document.getElementById('nome_pasta_excluir');

const ehSecaoAnual = (classe) => classe === 'tela_fundo_financas' || classe === 'tela_fundo_calendario';
const ehSecaoChecklist = (classe) => Boolean(CONFIG_PASTAS_LISTA[classe]);

window.CriarPasta = function (classeSecao) {
    secaoAtualPasta = classeSecao;
    if (inputNomePasta) {
        inputNomePasta.value = '';
        if (ehSecaoAnual(classeSecao)) {
            inputNomePasta.placeholder = 'Digite o ano (ex: 2026)';
            inputNomePasta.setAttribute('inputmode', 'numeric');
        } else {
            inputNomePasta.placeholder = 'Nome da pasta';
            inputNomePasta.removeAttribute('inputmode');
        }
    }
    dialogCriarPasta?.showModal();
    setTimeout(() => inputNomePasta?.focus(), 50);
};

window.FecharDialogCriarPasta = function () {
    dialogCriarPasta?.close();
};

window.ConfirmarCriacaoPasta = function () {
    const valor = inputNomePasta ? inputNomePasta.value.trim() : '';
    if (!valor || !secaoAtualPasta) return;

    const isAnual = ehSecaoAnual(secaoAtualPasta);
    const nomeFinal = isAnual ? (valor.replace(/\D/g, '') || valor) : valor;

    const novaPasta = {
        id: String(Date.now()),
        nome: nomeFinal,
        ano: isAnual ? nomeFinal : '',
        secaoClasse: secaoAtualPasta
    };

    const pastas = lerStorageJSON(STORAGE_KEYS.PASTAS, []);
    pastas.push(novaPasta);
    salvarStorageJSON(STORAGE_KEYS.PASTAS, pastas);
    salvarDadosNuvem('pastas', 'global', pastas);

    adicionarPastaNaTela(novaPasta);
    FecharDialogCriarPasta();
};

inputNomePasta?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        ConfirmarCriacaoPasta();
    }
});

function abrirDialogExcluirPasta(pastaObj) {
    pastaPendenteExclusao = pastaObj;
    if (textoNomePastaExcluir) {
        textoNomePastaExcluir.textContent = `Pasta: "${pastaObj.nome}"`;
    }
    dialogExcluirPasta?.showModal();
}

document.getElementById('btn_nao_excluir')?.addEventListener('click', () => {
    pastaPendenteExclusao = null;
    dialogExcluirPasta?.close();
});

document.getElementById('btn_sim_excluir')?.addEventListener('click', () => {
    if (!pastaPendenteExclusao) return;
    const id = String(pastaPendenteExclusao.id);
    pastaPendenteExclusao = null;
    dialogExcluirPasta?.close();

    const atualizadas = lerStorageJSON(STORAGE_KEYS.PASTAS, []).filter(p => String(p.id) !== id);
    salvarStorageJSON(STORAGE_KEYS.PASTAS, atualizadas);
    salvarDadosNuvem('pastas', 'global', atualizadas);

    PREFIXOS_DADOS_USUARIO.forEach(prefixo => localStorage.removeItem(prefixo + id));

    document.querySelector(`.pasta_botao[data-id="${id}"]`)?.remove();
});

function configurarPressaoLongaPasta(botao, pastaObj) {
    let timer = null;
    let pressaoLonga = false;
    let inicio = null;

    const limpar = () => {
        clearTimeout(timer);
        timer = null;
        botao.classList.remove('pressionando_pasta');
    };

    botao.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        pressaoLonga = false;
        inicio = { x: e.clientX, y: e.clientY };
        botao.classList.add('pressionando_pasta');

        timer = setTimeout(() => {
            pressaoLonga = true;
            botao.classList.remove('pressionando_pasta');
            abrirDialogExcluirPasta(pastaObj);
        }, 550);
    });

    botao.addEventListener('pointermove', (e) => {
        if (!timer || !inicio) return;
        if (Math.abs(e.clientX - inicio.x) > 10 || Math.abs(e.clientY - inicio.y) > 10) limpar();
    });

    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => botao.addEventListener(ev, limpar));

    botao.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        limpar();
        abrirDialogExcluirPasta(pastaObj);
    });

    botao.addEventListener('click', () => {
        if (pressaoLonga) {
            pressaoLonga = false;
            return;
        }
        AbrirPasta(pastaObj.id, pastaObj.secaoClasse, pastaObj.nome);
    });
}

function adicionarPastaNaTela(pastaObj) {
    const container = document.querySelector(`.${pastaObj.secaoClasse} .painel_pastas_secao_pastas`);
    const modelo = document.querySelector('.modelo_pasta .pasta_botao');
    if (!container || !modelo) return;

    const btn = modelo.cloneNode(true);
    btn.querySelector('.pasta_nome').textContent = `📁 ${pastaObj.nome} ➡`;
    btn.dataset.id = pastaObj.id;
    btn.dataset.secao = pastaObj.secaoClasse;
    btn.dataset.nome = pastaObj.nome;

    configurarPressaoLongaPasta(btn, pastaObj);
    container.appendChild(btn);
}

// ==========================================================================
// 4. ROTEAMENTO PARA DENTRO DE CADA PASTA PERSONALIZADA
// ==========================================================================
window.AbrirPasta = function (id, secaoClasse, nomePasta) {
    const pastas = lerStorageJSON(STORAGE_KEYS.PASTAS, []);
    const encontrada = pastas.find(item => String(item.id) === String(id));

    const nomeFinal = nomePasta || encontrada?.nome || 'Pasta';
    const secaoFinal = secaoClasse || encontrada?.secaoClasse || 'tela_fundo_historias';
    const cfg = CONFIG_SECOES[secaoFinal] || CONFIG_SECOES.tela_fundo_historias;

    pastaAbertaAtual = {
        id: String(id),
        nome: nomeFinal,
        ano: encontrada?.ano || nomeFinal,
        secaoClasse: secaoFinal,
        secaoId: cfg.secaoId
    };

    if (ehSecaoChecklist(secaoFinal)) {
        abrirPastaChecklist(pastaAbertaAtual);
        return;
    }

    if (secaoFinal === 'tela_fundo_financas') {
        renderizarPainelAnualFinancas(pastaAbertaAtual);
        document.getElementById('btn_voltar_secao_financas').onclick = () => AbrirSecao('financas');
        AbrirSecao('pasta_financas_anual');
        return;
    }

    if (secaoFinal === 'tela_fundo_calendario') {
        renderizarPainelAnualCalendario(pastaAbertaAtual);
        document.getElementById('btn_voltar_secao_calendario').onclick = () => AbrirSecao('calendario');
        AbrirSecao('pasta_calendario_anual');
        return;
    }

    if (secaoFinal === 'tela_fundo_cabelos') {
        renderizarBlocosCabelosPasta(pastaAbertaAtual);
        document.getElementById('btn_voltar_secao_cabelos').onclick = () => AbrirSecao('cabelos');
        AbrirSecao('pasta_cabelos_blocos');
        return;
    }

    const tituloEl = document.getElementById('titulo_pasta_aberta');
    const descEl = document.getElementById('descricao_pasta_aberta');
    const textoEl = document.getElementById('texto_pasta_aberta');

    if (tituloEl) tituloEl.textContent = `📝 ${nomeFinal}`;
    if (descEl) descEl.textContent = cfg.descricao;
    if (textoEl) {
        textoEl.value = localStorage.getItem(STORAGE_KEYS.CONTEUDO_HISTORIA + pastaAbertaAtual.id) || '';
    }

    document.getElementById('btn_voltar_secao_pasta').onclick = () => {
        salvarHistoriaAtual();
        AbrirSecao(pastaAbertaAtual.secaoId);
    };

    AbrirSecao('pasta_interna');
};

// ==========================================================================
// 5. MOTOR UNIFICADO DAS PASTAS DE CHECKLIST
// ==========================================================================
const fundoPastaLista = document.getElementById('fundo_pasta_lista');
const tituloPastaLista = document.getElementById('titulo_pasta_lista');
const descricaoPastaLista = document.getElementById('descricao_pasta_lista');
const containerItensLista = document.getElementById('container_itens_lista');
const btnAbrirDialogItem = document.getElementById('btn_abrir_dialog_item');
const btnVoltarPastaLista = document.getElementById('btn_voltar_pasta_lista');

const dialogItemLista = document.getElementById('dialog_item_lista');
const tituloDialogItem = document.getElementById('titulo_dialog_item');
const subtituloDialogItem = document.getElementById('subtitulo_dialog_item');
const inputNomeItemLista = document.getElementById('input_nome_item_lista');
const btnSalvarDialogItem = document.getElementById('btn_salvar_dialog_item');
const btnCancelarDialogItem = document.getElementById('btn_cancelar_dialog_item');
const btnFecharDialogItem = document.getElementById('btn_fechar_dialog_item');

let itemEmEdicaoId = null;

function obterItensPastaChecklist(pastaId) {
    return lerStorageJSON(STORAGE_KEYS.ITENS_LISTA + pastaId, []);
}

function salvarItensPastaChecklist(pastaId, itens) {
    salvarStorageJSON(STORAGE_KEYS.ITENS_LISTA + pastaId, itens);
    salvarDadosNuvem('checklist', pastaId, itens);
}

function abrirDialogAdicionarOuEditarItem(itemExistente = null) {
    if (!pastaAbertaAtual) return;
    const cfgLista = CONFIG_PASTAS_LISTA[pastaAbertaAtual.secaoClasse];
    if (!cfgLista) return;

    itemEmEdicaoId = itemExistente ? itemExistente.id : null;

    if (tituloDialogItem) {
        tituloDialogItem.textContent = itemExistente ? 'Editar registro ✎' : cfgLista.dialogTitulo;
    }
    if (subtituloDialogItem) {
        subtituloDialogItem.textContent = itemExistente
            ? 'Altere o nome abaixo e clique em salvar.'
            : cfgLista.dialogSubtitulo;
    }
    if (inputNomeItemLista) {
        inputNomeItemLista.placeholder = cfgLista.placeholder;
        inputNomeItemLista.value = itemExistente ? itemExistente.texto : '';
    }

    dialogItemLista?.showModal();
    setTimeout(() => {
        inputNomeItemLista?.focus();
        if (itemExistente) inputNomeItemLista?.select();
    }, 40);
}

function salvarItemDialog() {
    if (!pastaAbertaAtual || !inputNomeItemLista) return;
    const texto = inputNomeItemLista.value.trim();
    if (!texto) return;

    const itens = obterItensPastaChecklist(pastaAbertaAtual.id);

    if (itemEmEdicaoId) {
        const alvo = itens.find(i => i.id === itemEmEdicaoId);
        if (alvo) alvo.texto = texto;
    } else {
        itens.push({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            texto,
            concluido: false
        });
    }

    salvarItensPastaChecklist(pastaAbertaAtual.id, itens);
    renderizarItensPastaChecklist();
    dialogItemLista?.close();
}

btnAbrirDialogItem?.addEventListener('click', () => abrirDialogAdicionarOuEditarItem(null));
btnSalvarDialogItem?.addEventListener('click', salvarItemDialog);
btnCancelarDialogItem?.addEventListener('click', () => dialogItemLista?.close());
btnFecharDialogItem?.addEventListener('click', () => dialogItemLista?.close());

inputNomeItemLista?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        salvarItemDialog();
    }
});

function renderizarItensPastaChecklist() {
    if (!pastaAbertaAtual || !containerItensLista) return;
    const cfgLista = CONFIG_PASTAS_LISTA[pastaAbertaAtual.secaoClasse];
    const itens = obterItensPastaChecklist(pastaAbertaAtual.id);

    containerItensLista.innerHTML = '';

    if (itens.length === 0) {
        const aviso = document.createElement('p');
        aviso.className = 'lista_vazia_aviso';
        aviso.textContent = cfgLista?.vazioTexto || 'Nenhum item cadastrado ainda.';
        containerItensLista.appendChild(aviso);
        return;
    }

    itens.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card_item_checklist' + (item.concluido ? ' concluido' : '');

        const btnCheck = document.createElement('button');
        btnCheck.type = 'button';
        btnCheck.className = 'bolinha_check_item';
        btnCheck.setAttribute('aria-label', 'Marcar como concluído');
        btnCheck.textContent = item.concluido ? '✓' : '';
        btnCheck.addEventListener('click', () => {
            item.concluido = !item.concluido;
            salvarItensPastaChecklist(pastaAbertaAtual.id, itens);
            renderizarItensPastaChecklist();
        });

        const spanTexto = document.createElement('span');
        spanTexto.className = 'texto_item_checklist';
        spanTexto.textContent = item.texto;
        spanTexto.addEventListener('click', () => {
            item.concluido = !item.concluido;
            salvarItensPastaChecklist(pastaAbertaAtual.id, itens);
            renderizarItensPastaChecklist();
        });

        const acoes = document.createElement('div');
        acoes.className = 'acoes_item_checklist';

        const btnEditar = document.createElement('button');
        btnEditar.type = 'button';
        btnEditar.className = 'btn_editar_item';
        btnEditar.title = 'Editar';
        btnEditar.textContent = '✎';
        btnEditar.addEventListener('click', () => abrirDialogAdicionarOuEditarItem(item));

        const btnExcluir = document.createElement('button');
        btnExcluir.type = 'button';
        btnExcluir.className = 'btn_excluir_item';
        btnExcluir.title = 'Excluir';
        btnExcluir.textContent = '✕';
        btnExcluir.addEventListener('click', () => {
            const filtrados = itens.filter(i => i.id !== item.id);
            salvarItensPastaChecklist(pastaAbertaAtual.id, filtrados);
            renderizarItensPastaChecklist();
        });

        acoes.append(btnEditar, btnExcluir);
        card.append(btnCheck, spanTexto, acoes);
        containerItensLista.appendChild(card);
    });
}

function abrirPastaChecklist(pastaObj) {
    const cfgSecao = CONFIG_SECOES[pastaObj.secaoClasse];
    const cfgLista = CONFIG_PASTAS_LISTA[pastaObj.secaoClasse];

    if (fundoPastaLista) {
        fundoPastaLista.className = `painel_fundo_secoes ${pastaObj.secaoClasse}`;
    }
    if (tituloPastaLista) {
        tituloPastaLista.textContent = `${cfgSecao?.icone || '📁'} ${pastaObj.nome}`;
    }
    if (descricaoPastaLista) {
        descricaoPastaLista.textContent = cfgSecao?.descricao || '';
    }
    if (btnAbrirDialogItem) {
        btnAbrirDialogItem.textContent = cfgLista?.botaoTexto || '+ Adicionar';
    }
    if (btnVoltarPastaLista) {
        btnVoltarPastaLista.onclick = () => AbrirSecao(pastaObj.secaoId);
    }

    renderizarItensPastaChecklist();
    AbrirSecao('pasta_lista_itens');
}

// ==========================================================================
// 6. SALVAMENTO AUTOMÁTICO DA HISTÓRIA (ESCRITA LIVRE)
// ==========================================================================
const textoPastaAberta = document.getElementById('texto_pasta_aberta');
const statusSalvamentoPasta = document.getElementById('status_salvamento_pasta');
let timerStatusHistoria = null;
let timerNuvemHistoria = null;

function salvarHistoriaAtual(enviarNuvem = true) {
    if (!pastaAbertaAtual || !textoPastaAberta) return;
    const texto = textoPastaAberta.value;
    localStorage.setItem(STORAGE_KEYS.CONTEUDO_HISTORIA + pastaAbertaAtual.id, texto);

    if (enviarNuvem) {
        clearTimeout(timerNuvemHistoria);
        timerNuvemHistoria = setTimeout(() => {
            salvarDadosNuvem('historia', pastaAbertaAtual.id, { texto });
        }, 450);
    }

    if (statusSalvamentoPasta) {
        statusSalvamentoPasta.textContent = 'Salvo ✓';
        clearTimeout(timerStatusHistoria);
        timerStatusHistoria = setTimeout(() => {
            statusSalvamentoPasta.textContent = 'Salvo';
        }, 1200);
    }
}

textoPastaAberta?.addEventListener('input', () => {
    if (statusSalvamentoPasta) statusSalvamentoPasta.textContent = 'Salvando...';
    salvarHistoriaAtual(true);
});

// ==========================================================================
// 7. AUTENTICAÇÃO POR E-MAIL, REDEFINIÇÃO, TROCA DE CONTA E NUVEM
// ==========================================================================
function emailValido(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function registrarContaSalva(email) {
    if (!email) return;
    const limpo = email.trim().toLowerCase();
    const contas = lerStorageJSON(STORAGE_KEYS.CONTAS, []);
    const atualizadas = [limpo, ...contas.filter(item => item !== limpo)].slice(0, 8);
    salvarStorageJSON(STORAGE_KEYS.CONTAS, atualizadas);
    localStorage.setItem(STORAGE_KEYS.CONTA_ATIVA, limpo);
}

function mostrarEtapaRecuperacao(etapa) {
    const p1 = document.querySelector('.etapa_identificacao_recuperacao');
    const p2 = document.querySelector('.etapa_nova_senha');
    const p3 = document.querySelector('.etapa_senha_validada');
    if (p1) p1.hidden = etapa !== 'identificacao';
    if (p2) p2.hidden = etapa !== 'nova_senha';
    if (p3) p3.hidden = etapa !== 'validada';
}

async function salvarDadosNuvem(tipo, chave, payload) {
    if (!usuarioAtual || !sessaoAtiva) return;
    const { error } = await sbClient
        .from('dados_secoes')
        .upsert(
            {
                usuario_id: usuarioAtual.id,
                tipo,
                chave,
                payload,
                atualizado_em: new Date().toISOString()
            },
            { onConflict: 'usuario_id,tipo,chave' }
        );

    if (error) console.error(`Erro ao salvar (${tipo}/${chave}) no Supabase:`, error);
}

async function carregarDadosDoBancoParaLocal() {
    if (!usuarioAtual || carregandoNuvemAtivo) return;
    carregandoNuvemAtivo = true;

    try {
        const { data, error } = await sbClient
            .from('dados_secoes')
            .select('tipo, chave, payload')
            .eq('usuario_id', usuarioAtual.id);

        if (error || !Array.isArray(data)) {
            console.warn('Erro ao buscar dados da nuvem:', error);
            return;
        }

        limparDadosLocaisDaConta();

        data.forEach(linha => {
            if (!linha || !linha.tipo) return;
            if (linha.tipo === 'pastas') {
                salvarStorageJSON(STORAGE_KEYS.PASTAS, Array.isArray(linha.payload) ? linha.payload : []);
            } else if (linha.tipo === 'historia') {
                localStorage.setItem(STORAGE_KEYS.CONTEUDO_HISTORIA + linha.chave, linha.payload?.texto || '');
            } else if (linha.tipo === 'checklist') {
                salvarStorageJSON(STORAGE_KEYS.ITENS_LISTA + linha.chave, Array.isArray(linha.payload) ? linha.payload : []);
            } else if (linha.tipo === 'financas') {
                salvarStorageJSON(STORAGE_KEYS.FINANCAS + linha.chave, linha.payload || { meses: {} });
            } else if (linha.tipo === 'calendario') {
                salvarStorageJSON(STORAGE_KEYS.CALENDARIO + linha.chave, linha.payload || { meses: {} });
            } else if (linha.tipo === 'cabelos') {
                salvarStorageJSON(STORAGE_KEYS.CABELOS + linha.chave, Array.isArray(linha.payload) ? linha.payload : []);
            } else if (linha.tipo === 'dados_pessoais') {
                salvarStorageJSON(STORAGE_KEYS.DADOS_PESSOAIS, linha.payload || {});
            } else if (linha.tipo === 'foto_perfil') {
                localStorage.setItem(STORAGE_KEYS.FOTO_PERFIL, linha.payload?.src || '');
            } else if (linha.tipo === 'config_app') {
                const cfg = { ...CONFIG_PADRAO, ...(linha.payload || {}) };
                configPendente = cfg;
                salvarStorageJSON(STORAGE_KEYS.CONFIG_APP, cfg);
            }
        });

        lerStorageJSON(STORAGE_KEYS.PASTAS, []).forEach(adicionarPastaNaTela);
        aplicarConfiguracaoNoApp(lerStorageJSON(STORAGE_KEYS.CONFIG_APP, configPendente));
        aplicarDadosNoPainelEsquerdoPerfil(obterDadosPessoaisSalvos());
        aplicarFotoGlobal(localStorage.getItem(STORAGE_KEYS.FOTO_PERFIL) || '', false);
    } finally {
        carregandoNuvemAtivo = false;
    }
}

window.CriarContaNaHora = async function () {
    const email = (document.getElementById('novo_login')?.value || '').trim().toLowerCase();
    const email2 = (document.getElementById('confirmar_novo_login')?.value || '').trim().toLowerCase();
    const senha = document.getElementById('nova_senha_cadastro')?.value || '';
    const senha2 = document.getElementById('confirmar_senha_cadastro')?.value || '';
    const erroEl = document.getElementById('erro_cadastro');
    const avisoEl = document.getElementById('aviso_cadastro');

    if (erroEl) erroEl.textContent = '';
    if (avisoEl) avisoEl.textContent = '';

    if (!email || !email2 || !senha || !senha2) {
        if (erroEl) erroEl.textContent = 'Preencha todos os campos.';
        return;
    }
    if (!emailValido(email)) {
        if (erroEl) erroEl.textContent = 'Digite um e-mail válido.';
        return;
    }
    if (email !== email2) {
        if (erroEl) erroEl.textContent = 'Os e-mails digitados não são iguais.';
        return;
    }
    if (senha.length < 6) {
        if (erroEl) erroEl.textContent = 'A senha deve ter pelo menos 6 caracteres.';
        return;
    }
    if (senha !== senha2) {
        if (erroEl) erroEl.textContent = 'As senhas digitadas não são iguais.';
        return;
    }

    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { data, error } = await sbClient.auth.signUp({
        email,
        password: senha,
        options: { emailRedirectTo: redirectTo }
    });

    if (error) {
        if (erroEl) erroEl.textContent = error.message;
        return;
    }

    registrarContaSalva(email);

    if (data.session && data.user) {
        usuarioAtual = data.user;
        sessaoAtiva = true;
        await carregarDadosDoBancoParaLocal();
        AbrirSecao('inicial');
        return;
    }

    if (avisoEl) {
        avisoEl.textContent = `Enviamos um link de confirmação para ${email}. Confirme o e-mail e depois faça login.`;
    }
};

window.FazerLogin = async function () {
    const email = (document.getElementById('identificacao_login')?.value || '').trim().toLowerCase();
    const senha = document.getElementById('senha_login')?.value || '';
    const erroEl = document.getElementById('erro_login');

    if (erroEl) erroEl.textContent = '';

    if (!email || !senha) {
        if (erroEl) erroEl.textContent = 'Preencha seu e-mail e senha.';
        return;
    }
    if (!emailValido(email)) {
        if (erroEl) erroEl.textContent = 'Digite um e-mail válido.';
        return;
    }

    const { data, error } = await sbClient.auth.signInWithPassword({ email, password: senha });
    if (error || !data.session) {
        if (erroEl) {
            erroEl.textContent = error?.message?.toLowerCase().includes('email not confirmed')
                ? 'Confirme seu e-mail antes de entrar.'
                : 'E-mail ou senha incorretos.';
        }
        return;
    }

    usuarioAtual = data.user;
    sessaoAtiva = true;
    registrarContaSalva(email);
    await carregarDadosDoBancoParaLocal();
    AbrirSecao('inicial');
};

window.IniciarRecuperacaoSenha = async function () {
    const email = (document.getElementById('identificacao_recuperacao')?.value || '').trim().toLowerCase();
    const erroEl = document.getElementById('erro_recuperacao');
    const avisoEl = document.getElementById('aviso_recuperacao');

    if (erroEl) erroEl.textContent = '';
    if (avisoEl) avisoEl.textContent = '';

    if (!email || !emailValido(email)) {
        if (erroEl) erroEl.textContent = 'Digite um e-mail válido cadastrado.';
        return;
    }

    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await sbClient.auth.resetPasswordForEmail(email, { redirectTo });

    if (error) {
        if (erroEl) erroEl.textContent = error.message;
        return;
    }

    localStorage.setItem(STORAGE_KEYS.EMAIL_RECUPERACAO, email);
    if (avisoEl) {
        avisoEl.textContent = `Enviamos o link de redefinição para ${email}. Abra o link no seu e-mail para criar a nova senha e receber o aviso.`;
    }
};

window.SalvarNovaSenhaRecuperacao = async function () {
    const s1 = document.getElementById('nova_senha')?.value || '';
    const s2 = document.getElementById('confirmar_nova_senha')?.value || '';
    const erroEl = document.getElementById('erro_nova_senha_rec');

    if (erroEl) erroEl.textContent = '';

    if (s1.length < 6) {
        if (erroEl) erroEl.textContent = 'A nova senha deve ter pelo menos 6 caracteres.';
        return;
    }
    if (s1 !== s2) {
        if (erroEl) erroEl.textContent = 'As senhas digitadas não são iguais.';
        return;
    }

    const { error } = await sbClient.auth.updateUser({ password: s1 });
    if (error) {
        if (erroEl) erroEl.textContent = error.message;
        return;
    }

    const emailNotificado = localStorage.getItem(STORAGE_KEYS.EMAIL_RECUPERACAO) || usuarioAtual?.email || '';
    if (emailNotificado) {
        localStorage.setItem('diario_memorias_notificacao_senha', JSON.stringify({
            email: emailNotificado,
            mensagem: 'Senha redefinida com sucesso',
            atualizadoEm: new Date().toISOString()
        }));
    }

    mostrarEtapaRecuperacao('validada');
};

async function sairDaContaParaLogin() {
    await sbClient.auth.signOut();
    usuarioAtual = null;
    sessaoAtiva = false;
    limparDadosLocaisDaConta();
    const campoSenha = document.getElementById('senha_login');
    if (campoSenha) campoSenha.value = '';
    AbrirSecao('login');
}

function renderizarListaContasSalvas() {
    const listaEl = document.getElementById('lista_contas_salvas');
    if (!listaEl) return;
    const contas = lerStorageJSON(STORAGE_KEYS.CONTAS, []);
    const ativa = (localStorage.getItem(STORAGE_KEYS.CONTA_ATIVA) || '').toLowerCase();
    listaEl.innerHTML = '';

    if (!contas.length) {
        listaEl.innerHTML = '<p class="texto_pequeno_restaurar">Nenhuma conta salva neste dispositivo ainda.</p>';
        return;
    }

    contas.forEach(email => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'item_conta_salva' + (email === ativa ? ' conta_ativa' : '');
        btn.innerHTML = `
            <div class="item_conta_info">
                <span class="item_conta_nome">${email}</span>
                <span class="item_conta_email">${email === ativa ? 'Conta conectada' : 'Trocar para esta conta'}</span>
            </div>
            <span>➜</span>
        `;
        btn.onclick = async () => {
            document.getElementById('dialog_trocar_conta')?.close();
            const inputLogin = document.getElementById('identificacao_login');
            const inputSenha = document.getElementById('senha_login');
            if (inputLogin) inputLogin.value = email;
            if (inputSenha) inputSenha.value = '';
            await sairDaContaParaLogin();
            setTimeout(() => inputSenha?.focus(), 60);
        };
        listaEl.appendChild(btn);
    });
}

// ==========================================================================
// 8. FINANÇAS E CALENDÁRIO ANUAIS
// ==========================================================================
const MESES_ANO = [
    'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
    'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'
];
const DIAS_SEMANA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'];

const formatarMoedaBR = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const parseMoedaBR = (t) => parseFloat(String(t || '').replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;

function renderizarPainelAnualFinancas(pastaObj) {
    const listaEl = document.getElementById('lista_meses_financas');
    const tituloEl = document.getElementById('titulo_financas_ano');
    if (!listaEl) return;

    const ano = pastaObj.ano || pastaObj.nome;
    if (tituloEl) tituloEl.textContent = `💰 Finanças ${ano}`;

    const dadosAno = lerStorageJSON(STORAGE_KEYS.FINANCAS + pastaObj.id, { meses: {} });
    listaEl.innerHTML = '';

    MESES_ANO.forEach((nomeMes, idx) => {
        if (!dadosAno.meses[idx]) dadosAno.meses[idx] = { salario: 0, contas: [] };
        const dadosMes = dadosAno.meses[idx];

        const card = document.createElement('div');
        card.className = 'fin_painel_mes';
        card.innerHTML = `
            <div class="fin_mes_rotulo">${nomeMes} DE ${ano}</div>
            <input type="text" class="fin_input_salario" inputmode="decimal" value="${dadosMes.salario > 0 ? formatarMoedaBR(dadosMes.salario) : ''}" placeholder="Salário: R$ 0,00">
            <div class="fin_resumo_linhas">
                <div class="fin_linha_resumo"><span>Despesas</span><span class="fin_valor_despesas">R$ 0,00</span></div>
                <div class="fin_linha_resumo"><span>Sobra</span><span class="fin_valor_sobra">R$ 0,00</span></div>
            </div>
            <div class="fin_contas_topo">
                <strong>Contas do mês</strong>
                <button type="button" class="fin_btn_add_conta">+ Adicionar conta</button>
            </div>
            <div class="fin_form_nova_conta" hidden>
                <input type="text" class="fin_input_nome_conta" placeholder="Nome da conta">
                <input type="text" class="fin_input_valor_conta" inputmode="decimal" placeholder="Valor (ex: 120,00)">
                <div class="fin_form_conta_botoes">
                    <button type="button" class="fin_btn_salvar_conta">Salvar</button>
                    <button type="button" class="fin_btn_cancelar_conta">Cancelar</button>
                </div>
            </div>
            <div class="fin_lista_contas"></div>
        `;

        const atualizar = () => {
            const despesas = dadosMes.contas.reduce((s, c) => s + (Number(c.valor) || 0), 0);
            const sobra = (Number(dadosMes.salario) || 0) - despesas;
            card.querySelector('.fin_valor_despesas').textContent = formatarMoedaBR(despesas);
            const sobraEl = card.querySelector('.fin_valor_sobra');
            sobraEl.textContent = formatarMoedaBR(sobra);
            sobraEl.classList.toggle('negativo', sobra < 0);

            const listaContas = card.querySelector('.fin_lista_contas');
            listaContas.innerHTML = '';
            dadosMes.contas.forEach(conta => {
                const item = document.createElement('div');
                item.className = 'fin_item_conta' + (conta.paga ? ' paga' : '');
                item.innerHTML = `
                    <div><div class="fin_conta_nome">${conta.nome}</div><small>${formatarMoedaBR(conta.valor)}</small></div>
                    <div style="display:flex;gap:6px;">
                        <button type="button" class="fin_btn_status ${conta.paga ? 'pago' : 'pendente'}">${conta.paga ? 'Pago ✓' : 'Pendente'}</button>
                        <button type="button" class="fin_btn_remover_conta">✕</button>
                    </div>
                `;
                item.querySelector('.fin_btn_status').onclick = () => {
                    conta.paga = !conta.paga;
                    salvarStorageJSON(STORAGE_KEYS.FINANCAS + pastaObj.id, dadosAno);
                    salvarDadosNuvem('financas', pastaObj.id, dadosAno);
                    atualizar();
                };
                item.querySelector('.fin_btn_remover_conta').onclick = () => {
                    dadosMes.contas = dadosMes.contas.filter(c => c.id !== conta.id);
                    salvarStorageJSON(STORAGE_KEYS.FINANCAS + pastaObj.id, dadosAno);
                    salvarDadosNuvem('financas', pastaObj.id, dadosAno);
                    atualizar();
                };
                listaContas.appendChild(item);
            });
        };

        const inputSal = card.querySelector('.fin_input_salario');
        inputSal.onchange = () => {
            dadosMes.salario = parseMoedaBR(inputSal.value);
            inputSal.value = dadosMes.salario > 0 ? formatarMoedaBR(dadosMes.salario) : '';
            salvarStorageJSON(STORAGE_KEYS.FINANCAS + pastaObj.id, dadosAno);
            salvarDadosNuvem('financas', pastaObj.id, dadosAno);
            atualizar();
        };

        const form = card.querySelector('.fin_form_nova_conta');
        card.querySelector('.fin_btn_add_conta').onclick = () => { form.hidden = !form.hidden; };
        card.querySelector('.fin_btn_cancelar_conta').onclick = () => { form.hidden = true; };
        card.querySelector('.fin_btn_salvar_conta').onclick = () => {
            const nome = card.querySelector('.fin_input_nome_conta').value.trim();
            const valor = parseMoedaBR(card.querySelector('.fin_input_valor_conta').value);
            if (!nome || valor <= 0) return;
            dadosMes.contas.push({ id: String(Date.now()), nome, valor, paga: false });
            salvarStorageJSON(STORAGE_KEYS.FINANCAS + pastaObj.id, dadosAno);
            salvarDadosNuvem('financas', pastaObj.id, dadosAno);
            card.querySelector('.fin_input_nome_conta').value = '';
            card.querySelector('.fin_input_valor_conta').value = '';
            form.hidden = true;
            atualizar();
        };

        atualizar();
        listaEl.appendChild(card);
    });
}

function renderizarPainelAnualCalendario(pastaObj) {
    const listaEl = document.getElementById('lista_meses_calendario');
    const tituloEl = document.getElementById('titulo_calendario_ano');
    if (!listaEl) return;

    const ano = parseInt(pastaObj.ano || pastaObj.nome, 10) || new Date().getFullYear();
    if (tituloEl) tituloEl.textContent = `📅 Calendário ${ano}`;

    const dadosAno = lerStorageJSON(STORAGE_KEYS.CALENDARIO + pastaObj.id, { meses: {} });
    listaEl.innerHTML = '';

    MESES_ANO.forEach((nomeMes, idx) => {
        if (!dadosAno.meses[idx]) dadosAno.meses[idx] = { diaSelecionado: null, eventos: [] };
        const dadosMes = dadosAno.meses[idx];
        const primeiroDia = new Date(ano, idx, 1).getDay();
        const totalDias = new Date(ano, idx + 1, 0).getDate();

        const card = document.createElement('div');
        card.className = 'cal_painel_mes';

        let diasHTML = '<div></div>'.repeat(primeiroDia);
        for (let d = 1; d <= totalDias; d++) {
            diasHTML += `<button type="button" class="cal_btn_dia" data-dia="${d}">${d}</button>`;
        }

        card.innerHTML = `
            <div class="cal_cabecalho_mes">
                <span class="cal_nome_mes">${nomeMes} DE ${ano}</span>
                <span class="cal_dia_selecionado_badge">Clique em um dia</span>
            </div>
            <div class="cal_grade_semana">${DIAS_SEMANA.map(s => `<div class="cal_dia_semana">${s}</div>`).join('')}</div>
            <div class="cal_grade_dias">${diasHTML}</div>
            <button type="button" class="cal_btn_add_evento">+ Adicionar evento</button>
            <div class="cal_form_evento" hidden>
                <div class="cal_form_linha_topo">
                    <input type="number" min="1" max="${totalDias}" class="cal_input_dia_evento" placeholder="Dia">
                    <input type="text" class="cal_input_titulo_evento" placeholder="Nome do evento">
                </div>
                <div class="cal_form_botoes">
                    <button type="button" class="cal_btn_salvar_evento">Salvar</button>
                    <button type="button" class="cal_btn_cancelar_evento">Cancelar</button>
                </div>
            </div>
            <div class="cal_lista_eventos"></div>
        `;

        const atualizar = () => {
            const comEvento = new Set(dadosMes.eventos.map(e => Number(e.dia)));
            card.querySelectorAll('.cal_btn_dia').forEach(btn => {
                const d = Number(btn.dataset.dia);
                btn.classList.toggle('selecionado', dadosMes.diaSelecionado === d);
                btn.classList.toggle('com_evento', comEvento.has(d));
            });
            card.querySelector('.cal_dia_selecionado_badge').textContent = dadosMes.diaSelecionado
                ? `Dia ${dadosMes.diaSelecionado}`
                : 'Clique em um dia';

            const listaEv = card.querySelector('.cal_lista_eventos');
            listaEv.innerHTML = '';
            [...dadosMes.eventos].sort((a, b) => a.dia - b.dia).forEach(ev => {
                const row = document.createElement('div');
                row.className = 'cal_item_evento' + (ev.cumprido ? ' cumprido' : '');
                row.innerHTML = `
                    <div class="cal_evento_esquerda">
                        <button type="button" class="cal_btn_cumprido ${ev.cumprido ? 'cumprido' : ''}">${ev.cumprido ? '✓' : ''}</button>
                        <div><small>Dia ${ev.dia}</small><div class="cal_evento_titulo">${ev.titulo}</div></div>
                    </div>
                    <button type="button" class="cal_btn_remover_evento">✕</button>
                `;
                row.querySelector('.cal_btn_cumprido').onclick = () => {
                    ev.cumprido = !ev.cumprido;
                    salvarStorageJSON(STORAGE_KEYS.CALENDARIO + pastaObj.id, dadosAno);
                    salvarDadosNuvem('calendario', pastaObj.id, dadosAno);
                    atualizar();
                };
                row.querySelector('.cal_btn_remover_evento').onclick = () => {
                    dadosMes.eventos = dadosMes.eventos.filter(x => x.id !== ev.id);
                    salvarStorageJSON(STORAGE_KEYS.CALENDARIO + pastaObj.id, dadosAno);
                    salvarDadosNuvem('calendario', pastaObj.id, dadosAno);
                    atualizar();
                };
                listaEv.appendChild(row);
            });
        };

        const form = card.querySelector('.cal_form_evento');
        const inputDia = card.querySelector('.cal_input_dia_evento');
        const inputTit = card.querySelector('.cal_input_titulo_evento');

        card.querySelectorAll('.cal_btn_dia').forEach(btn => {
            btn.onclick = () => {
                const d = Number(btn.dataset.dia);
                dadosMes.diaSelecionado = dadosMes.diaSelecionado === d ? null : d;
                if (dadosMes.diaSelecionado) inputDia.value = d;
                salvarStorageJSON(STORAGE_KEYS.CALENDARIO + pastaObj.id, dadosAno);
                salvarDadosNuvem('calendario', pastaObj.id, dadosAno);
                atualizar();
            };
        });

        card.querySelector('.cal_btn_add_evento').onclick = () => {
            form.hidden = !form.hidden;
            if (!form.hidden && dadosMes.diaSelecionado) inputDia.value = dadosMes.diaSelecionado;
        };
        card.querySelector('.cal_btn_cancelar_evento').onclick = () => { form.hidden = true; };
        card.querySelector('.cal_btn_salvar_evento').onclick = () => {
            const dia = parseInt(inputDia.value, 10);
            const titulo = inputTit.value.trim();
            if (!titulo || isNaN(dia) || dia < 1 || dia > totalDias) return;
            dadosMes.eventos.push({ id: String(Date.now()), dia, titulo, cumprido: false });
            salvarStorageJSON(STORAGE_KEYS.CALENDARIO + pastaObj.id, dadosAno);
            salvarDadosNuvem('calendario', pastaObj.id, dadosAno);
            inputTit.value = '';
            form.hidden = true;
            atualizar();
        };

        atualizar();
        listaEl.appendChild(card);
    });
}

// ==========================================================================
// 9. CABELOS (BLOCOS COM ANOTAÇÕES, FOTOS E LINKS)
// ==========================================================================
const listaBlocosCabelos = document.getElementById('cab_lista_blocos');
const dialogEditarBlocoCabelo = document.getElementById('dialog_editar_bloco_cabelo');
const inputNomeBlocoCabelo = document.getElementById('input_dialog_nome_bloco_cabelo');
let contextoBlocoCabelo = null;
const timersNuvemCabelos = new Map();

function obterBlocosCabelos(pastaId) {
    const salvos = lerStorageJSON(STORAGE_KEYS.CABELOS + pastaId, null);
    if (Array.isArray(salvos) && salvos.length) return salvos;
    const padrao = [{ id: `bloco_${Date.now()}`, nome: 'Estilo 1', texto: '', itens: [] }];
    salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaId, padrao);
    return padrao;
}

function salvarBlocosCabelos(pastaId, blocos, debounce = false) {
    salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaId, blocos);
    if (!debounce) {
        salvarDadosNuvem('cabelos', pastaId, blocos);
        return;
    }
    clearTimeout(timersNuvemCabelos.get(pastaId));
    const timer = setTimeout(() => {
        salvarDadosNuvem('cabelos', pastaId, blocos);
    }, 450);
    timersNuvemCabelos.set(pastaId, timer);
}

document.getElementById('btn_cancelar_nome_bloco_cabelo')?.addEventListener('click', () => {
    contextoBlocoCabelo = null;
    dialogEditarBlocoCabelo?.close();
});

document.getElementById('form_editar_bloco_cabelo')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const novoNome = inputNomeBlocoCabelo?.value.trim();
    if (!contextoBlocoCabelo || !novoNome) return;
    contextoBlocoCabelo.bloco.nome = novoNome;
    salvarBlocosCabelos(contextoBlocoCabelo.pastaId, contextoBlocoCabelo.blocos, false);
    dialogEditarBlocoCabelo?.close();
    renderizarBlocosCabelosPasta(pastaAbertaAtual);
});

document.getElementById('cab_btn_criar_bloco')?.addEventListener('click', () => {
    if (!pastaAbertaAtual) return;
    const blocos = obterBlocosCabelos(pastaAbertaAtual.id);
    blocos.push({ id: `bloco_${Date.now()}`, nome: `Estilo ${blocos.length + 1}`, texto: '', itens: [] });
    salvarBlocosCabelos(pastaAbertaAtual.id, blocos, false);
    renderizarBlocosCabelosPasta(pastaAbertaAtual);
});

function renderizarBlocosCabelosPasta(pastaObj) {
    if (!listaBlocosCabelos) return;
    document.getElementById('titulo_pasta_cabelos').textContent = `💇‍♀️ ${pastaObj.nome}`;
    const blocos = obterBlocosCabelos(pastaObj.id);
    listaBlocosCabelos.innerHTML = '';

    blocos.forEach((bloco, idx) => {
        const box = document.createElement('div');
        box.className = 'cab_bloco_retangulo';
        box.innerHTML = `
            <div class="cab_bloco_topo">
                <button type="button" class="cab_bloco_titulo_btn">${bloco.nome} ✎</button>
                ${blocos.length > 1 ? '<button type="button" class="cab_btn_excluir_bloco">✕</button>' : ''}
            </div>
            <textarea class="cab_bloco_anotacao" placeholder="Anotações sobre esse corte, cor ou cuidado..." rows="3">${bloco.texto || ''}</textarea>
            <div class="cab_bloco_acoes">
                <input type="file" class="cab_input_foto_bloco" accept="image/*" multiple hidden>
                <button type="button" class="cab_btn_acao_bloco cab_btn_foto">📷 Foto</button>
                <button type="button" class="cab_btn_acao_bloco cab_btn_link">🔗 Link</button>
            </div>
            <div class="cab_form_link_bloco" hidden>
                <input type="url" class="cab_input_url_bloco" placeholder="Cole o link aqui...">
                <div class="cab_form_link_botoes">
                    <button type="button" class="cab_btn_confirmar_link_bloco">Salvar</button>
                    <button type="button" class="cab_btn_cancelar_link_bloco">Cancelar</button>
                </div>
            </div>
            <div class="cab_bloco_midias"></div>
        `;

        box.querySelector('.cab_bloco_titulo_btn').onclick = () => {
            contextoBlocoCabelo = { pastaId: pastaObj.id, blocos, bloco };
            inputNomeBlocoCabelo.value = bloco.nome;
            dialogEditarBlocoCabelo?.showModal();
        };

        box.querySelector('.cab_btn_excluir_bloco')?.addEventListener('click', () => {
            blocos.splice(idx, 1);
            salvarBlocosCabelos(pastaObj.id, blocos, false);
            renderizarBlocosCabelosPasta(pastaObj);
        });

        const textarea = box.querySelector('.cab_bloco_anotacao');
        textarea.oninput = () => {
            bloco.texto = textarea.value;
            salvarBlocosCabelos(pastaObj.id, blocos, true);
        };

        const midiasEl = box.querySelector('.cab_bloco_midias');
        const renderMidias = () => {
            midiasEl.innerHTML = '';
            const colFotos = document.createElement('div');
            colFotos.className = 'cab_coluna_fotos';
            const colLinks = document.createElement('div');
            colLinks.className = 'cab_coluna_links';

            (bloco.itens || []).forEach(item => {
                if (item.tipo === 'foto') {
                    const card = document.createElement('div');
                    card.className = 'cab_foto_card';
                    card.innerHTML = `<img src="${item.src}" class="cab_foto_img"><button type="button" class="cab_btn_remover_item">✕</button>`;
                    card.querySelector('button').onclick = () => {
                        bloco.itens = bloco.itens.filter(x => x.id !== item.id);
                        salvarBlocosCabelos(pastaObj.id, blocos, false);
                        renderMidias();
                    };
                    colFotos.appendChild(card);
                } else {
                    const row = document.createElement('div');
                    row.className = 'cab_link_item';
                    row.innerHTML = `<a href="${item.url}" target="_blank" rel="noopener noreferrer" class="cab_link_ancora"><span class="cab_link_texto_url">${item.url}</span></a><button type="button" class="cab_btn_remover_link">✕</button>`;
                    row.querySelector('button').onclick = () => {
                        bloco.itens = bloco.itens.filter(x => x.id !== item.id);
                        salvarBlocosCabelos(pastaObj.id, blocos, false);
                        renderMidias();
                    };
                    colLinks.appendChild(row);
                }
            });

            midiasEl.append(colFotos, colLinks);
        };

        const inputFoto = box.querySelector('.cab_input_foto_bloco');
        box.querySelector('.cab_btn_foto').onclick = () => inputFoto.click();
        inputFoto.onchange = async () => {
            for (const arq of Array.from(inputFoto.files || [])) {
                try {
                    const srcComprimida = await comprimirImagemArquivo(arq, 640, 0.7);
                    bloco.itens.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, tipo: 'foto', src: srcComprimida });
                    salvarBlocosCabelos(pastaObj.id, blocos, false);
                    renderMidias();
                } catch (err) {
                    console.error(err);
                }
            }
            inputFoto.value = '';
        };

        const formLink = box.querySelector('.cab_form_link_bloco');
        box.querySelector('.cab_btn_link').onclick = () => { formLink.hidden = !formLink.hidden; };
        box.querySelector('.cab_btn_cancelar_link_bloco').onclick = () => { formLink.hidden = true; };
        box.querySelector('.cab_btn_confirmar_link_bloco').onclick = () => {
            const url = box.querySelector('.cab_input_url_bloco').value.trim();
            if (!url) return;
            bloco.itens.push({ id: String(Date.now()), tipo: 'link', url });
            salvarBlocosCabelos(pastaObj.id, blocos, false);
            box.querySelector('.cab_input_url_bloco').value = '';
            formLink.hidden = true;
            renderMidias();
        };

        renderMidias();
        listaBlocosCabelos.appendChild(box);
    });
}

// ==========================================================================
// 10. PERFIL, DADOS PESSOAIS E CONFIGURAÇÕES
// ==========================================================================
const AVATARES_SALVOS = [
    { nome: 'Avatar 1', src: './img/avatares/avatar1.png' },
    { nome: 'Avatar 2', src: './img/avatares/avatar2.png' },
    { nome: 'Avatar 3', src: './img/avatares/avatar3.png' }
];

function obterDadosPessoaisSalvos() {
    return lerStorageJSON(STORAGE_KEYS.DADOS_PESSOAIS, { nome: '', idade: '', peso: '', altura: '', email: '', telefone: '' });
}

function aplicarDadosNoPainelEsquerdoPerfil(d) {
    document.getElementById('perfil_nome_usuario').textContent = d.nome ? `👱‍♀️ ${d.nome}` : 'Nome de usuário';
    document.getElementById('perfil_idade').textContent = d.idade ? `${d.idade} anos` : 'Idade';
    document.getElementById('perfil_altura').textContent = d.altura ? `${d.altura} m` : 'Altura';
    document.getElementById('perfil_peso').textContent = d.peso ? `${d.peso} kg` : 'Peso';
    document.getElementById('perfil_email').textContent = d.email || 'E-mail';
    document.getElementById('perfil_telefone').textContent = d.telefone || 'Telefone';
}

function preencherCamposDadosPessoais() {
    const d = obterDadosPessoaisSalvos();
    document.getElementById('input_dp_nome').value = d.nome || '';
    document.getElementById('input_dp_idade').value = d.idade || '';
    document.getElementById('input_dp_peso').value = d.peso || '';
    document.getElementById('input_dp_altura').value = d.altura || '';
    document.getElementById('input_dp_email').value = d.email || '';
    document.getElementById('input_dp_telefone').value = d.telefone || '';
}

document.getElementById('btn_cancelar_dados_pessoais')?.addEventListener('click', () => AbrirSecao('perfil'));
document.getElementById('form_dados_pessoais')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const novos = {
        nome: document.getElementById('input_dp_nome').value.trim(),
        idade: document.getElementById('input_dp_idade').value.trim(),
        peso: document.getElementById('input_dp_peso').value.trim(),
        altura: document.getElementById('input_dp_altura').value.trim(),
        email: document.getElementById('input_dp_email').value.trim(),
        telefone: document.getElementById('input_dp_telefone').value.trim()
    };
    salvarStorageJSON(STORAGE_KEYS.DADOS_PESSOAIS, novos);
    salvarDadosNuvem('dados_pessoais', 'perfil', novos);
    aplicarDadosNoPainelEsquerdoPerfil(novos);
    AbrirSecao('perfil');
});

function aplicarFotoGlobal(src, enviarNuvem = true) {
    ['foto_perfil_usuario', 'foto_inicial_usuario', 'foto_config_usuario'].forEach(id => {
        const img = document.getElementById(id);
        if (!img) return;
        if (src) {
            img.src = src;
            img.style.display = 'block';
            img.parentElement?.classList.add('com_foto');
        } else {
            img.style.display = 'none';
            img.parentElement?.classList.remove('com_foto');
        }
    });
    localStorage.setItem(STORAGE_KEYS.FOTO_PERFIL, src || '');
    if (enviarNuvem && usuarioAtual) {
        salvarDadosNuvem('foto_perfil', 'avatar', { src: src || '' });
    }
}

window.AlterarFoto = () => document.getElementById('dialog_origem_foto')?.showModal();
document.getElementById('btn_cancelar_origem_foto')?.addEventListener('click', () => document.getElementById('dialog_origem_foto')?.close());
document.getElementById('btn_escolher_galeria')?.addEventListener('click', () => {
    document.getElementById('dialog_origem_foto')?.close();
    document.getElementById('input_foto_perfil')?.click();
});
document.getElementById('input_foto_perfil')?.addEventListener('change', async function () {
    const file = this.files?.[0];
    if (!file) return;
    try {
        const srcComprimida = await comprimirImagemArquivo(file, 360, 0.75);
        aplicarFotoGlobal(srcComprimida, true);
    } catch (err) {
        console.error(err);
    }
    this.value = '';
});
document.getElementById('btn_escolher_avatar')?.addEventListener('click', () => {
    document.getElementById('dialog_origem_foto')?.close();
    const grade = document.getElementById('grade_avatares_salvos');
    grade.innerHTML = '';
    AVATARES_SALVOS.forEach(av => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn_avatar_item';
        btn.innerHTML = `<img src="${av.src}" alt="${av.nome}"><span>${av.nome}</span>`;
        btn.onclick = () => {
            aplicarFotoGlobal(av.src, true);
            document.getElementById('dialog_lista_avatares')?.close();
        };
        grade.appendChild(btn);
    });
    document.getElementById('dialog_lista_avatares')?.showModal();
});
document.getElementById('btn_voltar_origem_foto')?.addEventListener('click', () => {
    document.getElementById('dialog_lista_avatares')?.close();
    document.getElementById('dialog_origem_foto')?.showModal();
});

window.AbrirDialogSair = () => document.getElementById('dialog_sair_conta')?.showModal();
document.getElementById('btn_nao_sair_conta')?.addEventListener('click', () => document.getElementById('dialog_sair_conta')?.close());
document.getElementById('btn_sim_sair_conta')?.addEventListener('click', async () => {
    document.getElementById('dialog_sair_conta')?.close();
    await sairDaContaParaLogin();
});

window.AbrirDialogTrocarConta = () => {
    renderizarListaContasSalvas();
    document.getElementById('dialog_trocar_conta')?.showModal();
};
document.getElementById('btn_fechar_trocar_conta')?.addEventListener('click', () => document.getElementById('dialog_trocar_conta')?.close());
document.getElementById('btn_entrar_outra_conta')?.addEventListener('click', async () => {
    document.getElementById('dialog_trocar_conta')?.close();
    const inputLogin = document.getElementById('identificacao_login');
    const inputSenha = document.getElementById('senha_login');
    if (inputLogin) inputLogin.value = '';
    if (inputSenha) inputSenha.value = '';
    await sairDaContaParaLogin();
    setTimeout(() => inputLogin?.focus(), 60);
});

const CONFIG_PADRAO = { tema: 'magico', modoNoturno: false, corFundoPasta: '', corTextoPasta: '' };
let configPendente = lerStorageJSON(STORAGE_KEYS.CONFIG_APP, { ...CONFIG_PADRAO });

function aplicarConfiguracaoNoApp(cfg) {
    document.body.dataset.temaApp = cfg.tema || 'magico';
    document.body.classList.toggle('modo_noturno_ativo', Boolean(cfg.modoNoturno));

    const btnNoturno = document.getElementById('btn_modo_noturno');
    btnNoturno?.classList.toggle('ativo', Boolean(cfg.modoNoturno));

    const areaEscrita = document.getElementById('texto_pasta_aberta');
    if (areaEscrita) {
        areaEscrita.style.backgroundColor = cfg.corFundoPasta || '';
        areaEscrita.style.color = cfg.corTextoPasta || '';
    }
}

window.SelecionarTemaConfig = (tema) => { configPendente.tema = tema; };
window.SelecionarCorFundoPasta = (cor) => { configPendente.corFundoPasta = cor; };
window.SelecionarCorTextoPasta = (cor) => { configPendente.corTextoPasta = cor; };
window.AlternarModoNoturno = () => {
    configPendente.modoNoturno = !configPendente.modoNoturno;
    salvarStorageJSON(STORAGE_KEYS.CONFIG_APP, configPendente);
    salvarDadosNuvem('config_app', 'geral', configPendente);
    aplicarConfiguracaoNoApp(configPendente);
};

window.AbrirDialogSalvarAlteracoes = () => document.getElementById('dialog_salvar_alteracoes')?.showModal();
document.getElementById('btn_nao_salvar_alteracoes')?.addEventListener('click', () => document.getElementById('dialog_salvar_alteracoes')?.close());
document.getElementById('btn_sim_salvar_alteracoes')?.addEventListener('click', () => {
    salvarStorageJSON(STORAGE_KEYS.CONFIG_APP, configPendente);
    salvarDadosNuvem('config_app', 'geral', configPendente);
    aplicarConfiguracaoNoApp(configPendente);
    document.getElementById('dialog_salvar_alteracoes')?.close();
});

window.AbrirDialogSeguranca = () => {
    const campoEmail = document.getElementById('input_login_senha');
    if (campoEmail && usuarioAtual?.email) {
        campoEmail.value = usuarioAtual.email;
    }
    const erro = document.getElementById('erro_alterar_senha');
    if (erro) erro.textContent = '';
    document.getElementById('dialog_alterar_senha')?.showModal();
};
document.getElementById('btn_cancelar_senha')?.addEventListener('click', () => document.getElementById('dialog_alterar_senha')?.close());
document.getElementById('btn_confirmar_mudar_senha')?.addEventListener('click', async () => {
    const s1 = document.getElementById('input_nova_senha')?.value || '';
    const s2 = document.getElementById('input_confirmar_nova_senha')?.value || '';
    const erro = document.getElementById('erro_alterar_senha');

    if (s1.length < 6 || s1 !== s2) {
        if (erro) erro.textContent = 'A nova senha deve ter pelo menos 6 caracteres e ser igual nos dois campos.';
        return;
    }

    if (sessaoAtiva && usuarioAtual) {
        const { error } = await sbClient.auth.updateUser({ password: s1 });
        if (error) {
            if (erro) erro.textContent = error.message;
            return;
        }
    }

    document.getElementById('dialog_alterar_senha')?.close();
    const n1 = document.getElementById('input_nova_senha');
    const n2 = document.getElementById('input_confirmar_nova_senha');
    if (n1) n1.value = '';
    if (n2) n2.value = '';
});

window.AbrirDialogRestaurarPadroes = () => document.getElementById('dialog_restaurar_padroes')?.showModal();
document.getElementById('btn_cancelar_restaurar')?.addEventListener('click', () => document.getElementById('dialog_restaurar_padroes')?.close());
document.getElementById('btn_confirmar_restaurar')?.addEventListener('click', () => {
    configPendente = { ...CONFIG_PADRAO };
    salvarStorageJSON(STORAGE_KEYS.CONFIG_APP, configPendente);
    salvarDadosNuvem('config_app', 'geral', configPendente);
    aplicarConfiguracaoNoApp(configPendente);
    document.getElementById('dialog_restaurar_padroes')?.close();
});

// ==========================================================================
// 11. INICIALIZAÇÃO DO APLICATIVO E PERSISTÊNCIA DE SESSÃO
// ==========================================================================
sbClient.auth.onAuthStateChange(async (event, session) => {
    usuarioAtual = session?.user || null;
    sessaoAtiva = Boolean(session?.user);

    if (event === 'PASSWORD_RECOVERY') {
        mostrarEtapaRecuperacao('nova_senha');
        AbrirSecao('recuperacao_senha');
        return;
    }

    if (event === 'SIGNED_IN' && sessaoAtiva) {
        if (usuarioAtual?.email) registrarContaSalva(usuarioAtual.email);
        await carregarDadosDoBancoParaLocal();
        const telaAtual = document.querySelector('.tela.tela_ativa')?.id;
        if (!telaAtual || TELAS_PUBLICAS.has(telaAtual)) {
            AbrirSecao('inicial');
        }
    }
});

(async function init() {
    aplicarConfiguracaoNoApp(configPendente);
    aplicarDadosNoPainelEsquerdoPerfil(obterDadosPessoaisSalvos());
    aplicarFotoGlobal(localStorage.getItem(STORAGE_KEYS.FOTO_PERFIL) || '', false);

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')
                .then(() => console.log('Service Worker registrado com sucesso.'))
                .catch((erro) => console.error('Falha ao registrar Service Worker:', erro));
        });
    }

    const { data } = await sbClient.auth.getSession();
    usuarioAtual = data?.session?.user || null;
    sessaoAtiva = Boolean(data?.session?.user);

    if (window.location.hash.includes('type=recovery')) {
        mostrarEtapaRecuperacao('nova_senha');
        AbrirSecao('recuperacao_senha');
        return;
    }

    if (sessaoAtiva) {
        if (usuarioAtual?.email) registrarContaSalva(usuarioAtual.email);
        await carregarDadosDoBancoParaLocal();
        AbrirSecao('inicial');
    } else {
        AbrirSecao('login');
    }
})();