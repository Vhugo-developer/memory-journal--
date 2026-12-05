const SUPABASE_URL = 'https://vvrfmpzncmzvkxmhdeif.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_1ucU2mwslPbONqObEdEbQQ_ZqXvY-S4';
const sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let usuarioAtual = null;

// Cadastro (com senha criptografada/hasheada no servidor do Supabase Auth)
window.CriarContaNaHora = async function () {
    const email = document.getElementById('novo_login')?.value.trim() || '';
    const email2 = document.getElementById('confirmar_novo_login')?.value.trim() || '';
    const senha = document.getElementById('nova_senha_cadastro')?.value || '';
    const senha2 = document.getElementById('confirmar_senha_cadastro')?.value || '';
    const erroEl = document.getElementById('erro_cadastro');

    if (!email || !email2 || !senha || !senha2) {
        if (erroEl) erroEl.textContent = 'Preencha todos os campos.';
        return;
    }
    if (email !== email2) {
        if (erroEl) erroEl.textContent = 'Os e-mails/logins não são iguais.';
        return;
    }
    if (senha !== senha2 || senha.length < 6) {
        if (erroEl) erroEl.textContent = 'As senhas devem ser iguais e ter pelo menos 6 caracteres.';
        return;
    }

    const { data, error } = await sbClient.auth.signUp({ email, password: senha });
    if (error) {
        if (erroEl) erroEl.textContent = error.message;
        return;
    }

    usuarioAtual = data.user;
    if (erroEl) erroEl.textContent = '';
    AbrirSecao('inicial');
};

// Login
window.FazerLogin = async function () {
    const email = document.getElementById('identificacao_login')?.value.trim() || '';
    const senha = document.getElementById('senha_login')?.value || '';
    const erroEl = document.getElementById('erro_login');

    if (!email || !senha) {
        if (erroEl) erroEl.textContent = 'Preencha seu e-mail e senha.';
        return;
    }

    const { data, error } = await sbClient.auth.signInWithPassword({ email, password: senha });
    if (error) {
        if (erroEl) erroEl.textContent = 'E-mail ou senha inválidos.';
        return;
    }

    usuarioAtual = data.user;
    if (erroEl) erroEl.textContent = '';
    await carregarDadosDoBancoParaLocal();
    AbrirSecao('inicial');
};

// Salvar qualquer seção (pastas, histórias, listas, finanças, calendário, cabelos)
async function salvarDadosNuvem(tipo, chave, payload) {
    if (!usuarioAtual) return;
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

    if (error) console.error('Erro ao salvar no Supabase:', error);
}

// Carregar dados do usuário ao entrar
async function carregarDadosDoBancoParaLocal() {
    if (!usuarioAtual) return;
    const { data, error } = await sbClient
        .from('dados_secoes')
        .select('tipo, chave, payload')
        .eq('usuario_id', usuarioAtual.id);

    if (error || !data) return;

    data.forEach(linha => {
        if (linha.tipo === 'pastas') {
            salvarStorageJSON(STORAGE_KEYS.PASTAS, linha.payload);
        } else if (linha.tipo === 'historia') {
            localStorage.setItem(STORAGE_KEYS.CONTEUDO_HISTORIA + linha.chave, linha.payload.texto || '');
        } else if (linha.tipo === 'checklist') {
            salvarStorageJSON(STORAGE_KEYS.ITENS_LISTA + linha.chave, linha.payload);
        } else if (linha.tipo === 'financas') {
            salvarStorageJSON(STORAGE_KEYS.FINANCAS + linha.chave, linha.payload);
        } else if (linha.tipo === 'calendario') {
            salvarStorageJSON(STORAGE_KEYS.CALENDARIO + linha.chave, linha.payload);
        } else if (linha.tipo === 'cabelos') {
            salvarStorageJSON(STORAGE_KEYS.CABELOS + linha.chave, linha.payload);
        }
    });
}

// ==========================================================================
// 1. NAVEGAÇÃO CENTRAL ENTRE TELAS
// ==========================================================================
const todasAsTelas = document.querySelectorAll('.tela:not(.modelo_pasta)');

window.AbrirSecao = function (nomeSecao) {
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
// 2. CONFIGURAÇÃO DAS SEÇÕES E ARMAZENAMENTO LOCAL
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
    SENHA_APP: 'diario_memorias_senha_app_v1'
};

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

// Configuração específica para as pastas com checklist (bolinha de check + dialog + editar/excluir)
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

    [
        STORAGE_KEYS.CONTEUDO_HISTORIA,
        STORAGE_KEYS.ITENS_LISTA,
        STORAGE_KEYS.FINANCAS,
        STORAGE_KEYS.CALENDARIO,
        STORAGE_KEYS.CABELOS
    ].forEach(prefixo => localStorage.removeItem(prefixo + id));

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

    // 1) Pastas com Checklist (Autocuidado, Filmes, Livros, Minhas Memórias, Compras)
    if (ehSecaoChecklist(secaoFinal)) {
        abrirPastaChecklist(pastaAbertaAtual);
        return;
    }

    // 2) Finanças Anual
    if (secaoFinal === 'tela_fundo_financas') {
        renderizarPainelAnualFinancas(pastaAbertaAtual);
        document.getElementById('btn_voltar_secao_financas').onclick = () => AbrirSecao('financas');
        AbrirSecao('pasta_financas_anual');
        return;
    }

    // 3) Calendário Anual
    if (secaoFinal === 'tela_fundo_calendario') {
        renderizarPainelAnualCalendario(pastaAbertaAtual);
        document.getElementById('btn_voltar_secao_calendario').onclick = () => AbrirSecao('calendario');
        AbrirSecao('pasta_calendario_anual');
        return;
    }

    // 4) Cabelos (Blocos com Fotos e Links)
    if (secaoFinal === 'tela_fundo_cabelos') {
        renderizarBlocosCabelosPasta(pastaAbertaAtual);
        document.getElementById('btn_voltar_secao_cabelos').onclick = () => AbrirSecao('cabelos');
        AbrirSecao('pasta_cabelos_blocos');
        return;
    }

    // 5) Minhas Histórias (Escrita livre ilimitada harmonizada)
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
//    (AUTOCUIDADO, FILMES, LIVROS, MINHAS MEMÓRIAS, COMPRAS)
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

function salvarHistoriaAtual() {
    if (!pastaAbertaAtual || !textoPastaAberta) return;
    localStorage.setItem(STORAGE_KEYS.CONTEUDO_HISTORIA + pastaAbertaAtual.id, textoPastaAberta.value);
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
    salvarHistoriaAtual();
});

// ==========================================================================
// 7. AUTENTICAÇÃO (LOGIN, CADASTRO E RECUPERAÇÃO DE SENHA)
// ==========================================================================
function obterCredenciaisSalvas() {
    return lerStorageJSON(STORAGE_KEYS.SENHA_APP, null);
}

window.FazerLogin = function () {
    const loginInput = document.getElementById('identificacao_login')?.value.trim() || '';
    const senhaInput = document.getElementById('senha_login')?.value || '';
    const erroEl = document.getElementById('erro_login');

    if (!loginInput || !senhaInput) {
        if (erroEl) erroEl.textContent = 'Preencha seu login e senha.';
        return;
    }

    const salvo = obterCredenciaisSalvas();
    if (!salvo) {
        // Primeiro acesso automático caso nenhuma conta tenha sido criada ainda
        salvarStorageJSON(STORAGE_KEYS.SENHA_APP, { login: loginInput, senha: senhaInput });
        if (erroEl) erroEl.textContent = '';
        AbrirSecao('inicial');
        return;
    }

    if (loginInput === salvo.login && senhaInput === salvo.senha) {
        if (erroEl) erroEl.textContent = '';
        AbrirSecao('inicial');
    } else {
        if (erroEl) erroEl.textContent = 'Login ou senha incorretos.';
    }
};

window.CriarContaNaHora = function () {
    const login1 = document.getElementById('novo_login')?.value.trim() || '';
    const login2 = document.getElementById('confirmar_novo_login')?.value.trim() || '';
    const senha1 = document.getElementById('nova_senha_cadastro')?.value || '';
    const senha2 = document.getElementById('confirmar_senha_cadastro')?.value || '';
    const erroEl = document.getElementById('erro_cadastro');

    if (!login1 || !login2 || !senha1 || !senha2) {
        if (erroEl) erroEl.textContent = 'Preencha todos os campos.';
        return;
    }
    if (login1 !== login2) {
        if (erroEl) erroEl.textContent = 'Os logins digitados não são iguais.';
        return;
    }
    if (senha1 !== senha2) {
        if (erroEl) erroEl.textContent = 'As senhas digitadas não são iguais.';
        return;
    }

    salvarStorageJSON(STORAGE_KEYS.SENHA_APP, { login: login1, senha: senha1 });
    if (erroEl) erroEl.textContent = '';
    AbrirSecao('inicial');
};

window.IniciarRecuperacaoSenha = function () {
    const loginDigitado = document.getElementById('identificacao_recuperacao')?.value.trim() || '';
    const erroEl = document.getElementById('erro_recuperacao');
    const salvo = obterCredenciaisSalvas();

    if (!loginDigitado) {
        if (erroEl) erroEl.textContent = 'Digite seu login.';
        return;
    }
    if (salvo && salvo.login !== loginDigitado) {
        if (erroEl) erroEl.textContent = 'Login não encontrado.';
        return;
    }

    if (erroEl) erroEl.textContent = '';
    document.querySelector('.etapa_identificacao_recuperacao').hidden = true;
    document.querySelector('.etapa_nova_senha').hidden = false;
};

window.SalvarNovaSenhaRecuperacao = function () {
    const s1 = document.getElementById('nova_senha')?.value || '';
    const s2 = document.getElementById('confirmar_nova_senha')?.value || '';
    const erroEl = document.getElementById('erro_nova_senha_rec');

    if (!s1 || s1 !== s2) {
        if (erroEl) erroEl.textContent = 'Digite e confirme a nova senha corretamente.';
        return;
    }

    const salvo = obterCredenciaisSalvas() || { login: document.getElementById('identificacao_recuperacao')?.value.trim() || 'usuario' };
    salvo.senha = s1;
    salvarStorageJSON(STORAGE_KEYS.SENHA_APP, salvo);

    document.querySelector('.etapa_nova_senha').hidden = true;
    document.querySelector('.etapa_senha_validada').hidden = false;
};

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
                    atualizar();
                };
                item.querySelector('.fin_btn_remover_conta').onclick = () => {
                    dadosMes.contas = dadosMes.contas.filter(c => c.id !== conta.id);
                    salvarStorageJSON(STORAGE_KEYS.FINANCAS + pastaObj.id, dadosAno);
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
                    atualizar();
                };
                row.querySelector('.cal_btn_remover_evento').onclick = () => {
                    dadosMes.eventos = dadosMes.eventos.filter(x => x.id !== ev.id);
                    salvarStorageJSON(STORAGE_KEYS.CALENDARIO + pastaObj.id, dadosAno);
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

function obterBlocosCabelos(pastaId) {
    const salvos = lerStorageJSON(STORAGE_KEYS.CABELOS + pastaId, null);
    if (Array.isArray(salvos) && salvos.length) return salvos;
    const padrao = [{ id: `bloco_${Date.now()}`, nome: 'Estilo 1', texto: '', itens: [] }];
    salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaId, padrao);
    return padrao;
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
    salvarStorageJSON(STORAGE_KEYS.CABELOS + contextoBlocoCabelo.pastaId, contextoBlocoCabelo.blocos);
    dialogEditarBlocoCabelo?.close();
    renderizarBlocosCabelosPasta(pastaAbertaAtual);
});

document.getElementById('cab_btn_criar_bloco')?.addEventListener('click', () => {
    if (!pastaAbertaAtual) return;
    const blocos = obterBlocosCabelos(pastaAbertaAtual.id);
    blocos.push({ id: `bloco_${Date.now()}`, nome: `Estilo ${blocos.length + 1}`, texto: '', itens: [] });
    salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaAbertaAtual.id, blocos);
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
            salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaObj.id, blocos);
            renderizarBlocosCabelosPasta(pastaObj);
        });

        const textarea = box.querySelector('.cab_bloco_anotacao');
        textarea.oninput = () => {
            bloco.texto = textarea.value;
            salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaObj.id, blocos);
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
                        salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaObj.id, blocos);
                        renderMidias();
                    };
                    colFotos.appendChild(card);
                } else {
                    const row = document.createElement('div');
                    row.className = 'cab_link_item';
                    row.innerHTML = `<a href="${item.url}" target="_blank" class="cab_link_ancora"><span class="cab_link_texto_url">${item.url}</span></a><button type="button" class="cab_btn_remover_link">✕</button>`;
                    row.querySelector('button').onclick = () => {
                        bloco.itens = bloco.itens.filter(x => x.id !== item.id);
                        salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaObj.id, blocos);
                        renderMidias();
                    };
                    colLinks.appendChild(row);
                }
            });

            midiasEl.append(colFotos, colLinks);
        };

        const inputFoto = box.querySelector('.cab_input_foto_bloco');
        box.querySelector('.cab_btn_foto').onclick = () => inputFoto.click();
        inputFoto.onchange = () => {
            Array.from(inputFoto.files || []).forEach(arq => {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    bloco.itens.push({ id: String(Date.now()), tipo: 'foto', src: ev.target.result });
                    salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaObj.id, blocos);
                    renderMidias();
                };
                reader.readAsDataURL(arq);
            });
            inputFoto.value = '';
        };

        const formLink = box.querySelector('.cab_form_link_bloco');
        box.querySelector('.cab_btn_link').onclick = () => { formLink.hidden = !formLink.hidden; };
        box.querySelector('.cab_btn_cancelar_link_bloco').onclick = () => { formLink.hidden = true; };
        box.querySelector('.cab_btn_confirmar_link_bloco').onclick = () => {
            const url = box.querySelector('.cab_input_url_bloco').value.trim();
            if (!url) return;
            bloco.itens.push({ id: String(Date.now()), tipo: 'link', url });
            salvarStorageJSON(STORAGE_KEYS.CABELOS + pastaObj.id, blocos);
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
    aplicarDadosNoPainelEsquerdoPerfil(novos);
    AbrirSecao('perfil');
});

// Foto de perfil
function aplicarFotoGlobal(src) {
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
    localStorage.setItem('diario_memorias_foto_perfil', src || '');
}

window.AlterarFoto = () => document.getElementById('dialog_origem_foto')?.showModal();
document.getElementById('btn_cancelar_origem_foto')?.addEventListener('click', () => document.getElementById('dialog_origem_foto')?.close());
document.getElementById('btn_escolher_galeria')?.addEventListener('click', () => {
    document.getElementById('dialog_origem_foto')?.close();
    document.getElementById('input_foto_perfil')?.click();
});
document.getElementById('input_foto_perfil')?.addEventListener('change', function () {
    const file = this.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => aplicarFotoGlobal(ev.target.result);
    reader.readAsDataURL(file);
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
            aplicarFotoGlobal(av.src);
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

// Sair / Trocar conta
window.AbrirDialogSair = () => document.getElementById('dialog_sair_conta')?.showModal();
document.getElementById('btn_nao_sair_conta')?.addEventListener('click', () => document.getElementById('dialog_sair_conta')?.close());
document.getElementById('btn_sim_sair_conta')?.addEventListener('click', () => {
    document.getElementById('dialog_sair_conta')?.close();
    AbrirSecao('login');
});
window.AbrirDialogTrocarConta = () => document.getElementById('dialog_trocar_conta')?.showModal();
document.getElementById('btn_fechar_trocar_conta')?.addEventListener('click', () => document.getElementById('dialog_trocar_conta')?.close());

// Configurações e Modo Noturno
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
    aplicarConfiguracaoNoApp(configPendente);
};

window.AbrirDialogSalvarAlteracoes = () => document.getElementById('dialog_salvar_alteracoes')?.showModal();
document.getElementById('btn_nao_salvar_alteracoes')?.addEventListener('click', () => document.getElementById('dialog_salvar_alteracoes')?.close());
document.getElementById('btn_sim_salvar_alteracoes')?.addEventListener('click', () => {
    salvarStorageJSON(STORAGE_KEYS.CONFIG_APP, configPendente);
    aplicarConfiguracaoNoApp(configPendente);
    document.getElementById('dialog_salvar_alteracoes')?.close();
});

window.AbrirDialogSeguranca = () => document.getElementById('dialog_alterar_senha')?.showModal();
document.getElementById('btn_cancelar_senha')?.addEventListener('click', () => document.getElementById('dialog_alterar_senha')?.close());
document.getElementById('btn_confirmar_mudar_senha')?.addEventListener('click', () => {
    const login = document.getElementById('input_login_senha')?.value.trim();
    const s1 = document.getElementById('input_nova_senha')?.value;
    const s2 = document.getElementById('input_confirmar_nova_senha')?.value;
    const erro = document.getElementById('erro_alterar_senha');
    if (!login || !s1 || s1 !== s2) {
        if (erro) erro.textContent = 'Preencha o login e confirme a nova senha.';
        return;
    }
    salvarStorageJSON(STORAGE_KEYS.SENHA_APP, { login, senha: s1 });
    document.getElementById('dialog_alterar_senha')?.close();
});

window.AbrirDialogRestaurarPadroes = () => document.getElementById('dialog_restaurar_padroes')?.showModal();
document.getElementById('btn_cancelar_restaurar')?.addEventListener('click', () => document.getElementById('dialog_restaurar_padroes')?.close());
document.getElementById('btn_confirmar_restaurar')?.addEventListener('click', () => {
    configPendente = { ...CONFIG_PADRAO };
    salvarStorageJSON(STORAGE_KEYS.CONFIG_APP, configPendente);
    aplicarConfiguracaoNoApp(configPendente);
    document.getElementById('dialog_restaurar_padroes')?.close();
});

// ==========================================================================
// 11. INICIALIZAÇÃO DO APLICATIVO
// ==========================================================================
(function init() {
    lerStorageJSON(STORAGE_KEYS.PASTAS, []).forEach(adicionarPastaNaTela);
    aplicarConfiguracaoNoApp(configPendente);
    aplicarDadosNoPainelEsquerdoPerfil(obterDadosPessoaisSalvos());
    aplicarFotoGlobal(localStorage.getItem('diario_memorias_foto_perfil') || '');
    AbrirSecao('login');
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')
                .then(() => console.log('Service Worker registrado com sucesso.'))
                .catch((erro) => console.error('Falha ao registrar Service Worker:', erro));
        });
    }
})();