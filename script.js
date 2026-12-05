// ==========================================
// 1. NAVEGAÇÃO ENTRE TELAS
// ==========================================

// Seleciona todas as telas (funciona tanto para <main> quanto <section>)
const telas = document.querySelectorAll('.tela:not(.modelo_pasta)');

window.AbrirSecao = function(nome) {
    // Oculta todas as telas
    telas.forEach(tela => {
        tela.style.display = 'none';
    });

    // Encontra a tela solicitada pelo ID
    const telaSelecionada = document.getElementById(nome);

    // Mostra a tela correspondente
    if (telaSelecionada) {
        // A tela de perfil usa grid no seu CSS; as demais usam flex
        if (telaSelecionada.classList.contains('tela_perfil')) {
            telaSelecionada.style.display = 'grid';
        } else {
            telaSelecionada.style.display = 'flex';
        }
    }
};

// Inicia mostrando somente a tela inicial
AbrirSecao('inicial');


// ==========================================
// 2. CRIAÇÃO DE PASTAS (MODAL + CLONE)
// ==========================================

let secaoAtualPasta = '';

const dialogCriarPasta = document.getElementById('dialog_criar_pasta');
const inputNomePasta = document.getElementById('nome_nova_pasta');

// Abre a janela para digitar o nome da pasta
window.CriarPasta = function(classeSecao) {
    secaoAtualPasta = classeSecao;
    if (inputNomePasta) inputNomePasta.value = '';
    if (dialogCriarPasta) dialogCriarPasta.showModal();
};

// Fecha a janela de criação
window.FecharDialogCriarPasta = function() {
    if (dialogCriarPasta) dialogCriarPasta.close();
};

// Confirma e adiciona a pasta dentro do painel da seção atual
window.ConfirmarCriacaoPasta = function() {
    const nome = inputNomePasta ? inputNomePasta.value.trim() : '';
    if (!nome) return;

    const containerSecao = document.querySelector(`.${secaoAtualPasta} .painel_pastas_secao_pastas`);
    const modelo = document.querySelector('.modelo_pasta .pasta_botao');

    if (containerSecao && modelo) {
        const novaPasta = modelo.cloneNode(true);
        const spanNome = novaPasta.querySelector('.pasta_nome');

        if (spanNome) {
            spanNome.textContent = `📁 ${nome} ➡`;
        }

        novaPasta.dataset.id = Date.now();
        novaPasta.dataset.secao = secaoAtualPasta;

        containerSecao.appendChild(novaPasta);
    }

    FecharDialogCriarPasta();
};

// Placeholder para quando você criar a tela interna de anotações da pasta
window.AbrirPasta = function(id, secao) {
    console.log('Abrindo pasta:', id, 'da seção:', secao);
};