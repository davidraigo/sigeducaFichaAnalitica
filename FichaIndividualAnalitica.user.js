// ==UserScript==
// @name         Ficha Individual Analítica / Boletim / Lista de Alunos v3
// @namespace    https://github.com/davidraigo/sigeducaFichaAnalitica
// @version      2.4
// @description  Ferramentas para analisar a ficha individual do GPE/Sigeduca (mapa de notas com recomposição e ordem alfabética, boletim e lista de alunos)
// @author       @davidraigo (Baseado no original de Lucas S Monteiro)
// @homepageURL  https://github.com/davidraigo/sigeducaFichaAnalitica
// @supportURL   https://github.com/davidraigo/sigeducaFichaAnalitica/issues
// @downloadURL  https://raw.githubusercontent.com/davidraigo/sigeducaFichaAnalitica/main/FichaIndividualAnalitica.user.js
// @updateURL    https://raw.githubusercontent.com/davidraigo/sigeducaFichaAnalitica/main/FichaIndividualAnalitica.user.js
// @license      MIT
// @require      https://code.jquery.com/jquery-3.6.0.min.js
// @match        http://sigeduca.seduc.mt.gov.br/ged/hwgedteladocumento.aspx*
// @match        https://sigeduca.seduc.mt.gov.br/ged/hwgedteladocumento.aspx*
// @icon         data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==
// @grant        none
// ==/UserScript==

/*
 * Projeto original: https://github.com/lksoumon/sigeducaFichaAnalitica
 * Autor original: Lucas S Monteiro
 * Licença: MIT
 *
 * Modificações deste fork em relação ao original:
 * - Adicionadas linhas de 1ª e 2ª Recomposição no "Mapa de todas as notas"
 * - Ordenação alfabética dos alunos no "Mapa de todas as notas"
 * - Linha "Média" passa a ler diretamente a coluna MA da ficha individual
 * - Adicionada linha "MF" (Média Final) logo abaixo de "Média"
 * - Linha "P/Aprov." passa a considerar a regra de recomposição no cálculo
 * - Boletim Escolar acumulado por bimestre (impressão A4)
 * - Geração de lista personalizada de alunos
 * - Relatório de Alunos Transferidos com consulta da escola atual na rede estadual
 */


function parseTable(htmlCode) {
    // Cria um elemento temporário para armazenar o código HTML
    htmlCode = htmlCode.replaceAll('<span style="font-size: 10px">', "");
    htmlCode = htmlCode.replaceAll('<span style="font-family: Arial">', "");
    htmlCode = htmlCode.replaceAll('</span>', "");
    //console.log(htmlCode);
    var tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlCode;

    // Obtém a tabela dentro do elemento temporário
    var table = tempDiv.querySelector('table');

    // Inicializa a matriz de saída
    var outputMatrix = [];

    // Obtém todas as linhas da tabela
    var rows = table.querySelectorAll('tr');

    // Itera sobre cada linha
    rows.forEach(function (row) {
        // Inicializa uma array para armazenar os valores da linha
        var rowValues = [];

        // Obtém todas as células da linha
        var cells = row.querySelectorAll('td');

        // Itera sobre cada célula
        cells.forEach(function (cell) {
            // Adiciona o valor da célula à array de valores da linha
            rowValues.push(cell.textContent.trim());
        });

        // Adiciona a array de valores da linha à matriz de saída
        outputMatrix.push(rowValues);
    });

    return outputMatrix;


}
function pegaCabecalho(dados) {

    var cabecalho = []; var calcBimes = 1; var calcOdds = 1;
    //var dadosCabec = document.getElementById("content").getElementsByTagName("table")[4].getElementsByTagName("tr");
    var dadosCabec = dados;
    //console.log(dados);
    for (let u = 0; u < dadosCabec[0].getElementsByTagName("td").length; u++) {

        if (dadosCabec[0].getElementsByTagName("td")[u].rowSpan == 2) {
            cabecalho.push(dadosCabec[0].getElementsByTagName("td")[u].getElementsByTagName("span")[0].textContent.trim());
        }

        if (dadosCabec[0].getElementsByTagName("td")[u].rowSpan == 1 && dadosCabec[0].getElementsByTagName("td")[u].colSpan == 2) {
            cabecalho.push("N" + calcBimes, "F" + calcBimes);
            calcBimes++;
        }
        if (dadosCabec[0].getElementsByTagName("td")[u].rowSpan == 1 && dadosCabec[0].getElementsByTagName("td")[u].colSpan == 1) {
            cabecalho.push("NR" + calcOdds);
            calcOdds++;
        }

        // if(dadosCabec[0].getElementsByTagName("td")[u].rowSpan == 1){
        //     if(dadosCabec[1].getElementsByTagName("td").length % 2 === 0){
        //         cabecalho.push("N"+calcBimes,"F"+calcBimes);
        //     }else{
        //         cabecalho.push("N"+calcBimes);
        //     }
        //     calcBimes++;
        // }


        //console.log(dadosCabec[0].getElementsByTagName("td")[u].getElementsByTagName("span")[0].textContent.trim());

    }
    //console.log(cabecalho);
    return cabecalho;
}
function coletarDados() {
    var infoCabecalho = pegaCabecalho(document.getElementById("content").getElementsByTagName("table")[4].getElementsByTagName("tr"));
    infoCabecalho.shift();

    var output = { 'dadosTurma': {}, 'alunos': {}, 'materias': [] };
    var tabelas = $('[id=content]');
    var escola = tabelas[0].getElementsByTagName("table")[2].getElementsByTagName("span")[2].textContent;
    var dadosTurma = document.getElementById("content").getElementsByTagName("p")[5].textContent;

    // --- NOVA FUNÇÃO PARA EXTRAIR DADOS COM SEGURANÇA ---
    function extrairDadoPorRotulo(tabela, rotulo) {
        let spans = tabela.getElementsByTagName("span");
        for (let i = 0; i < spans.length; i++) {
            if (spans[i].textContent.trim() === rotulo) {
                // O dado geralmente está no span seguinte ou no textContent do elemento pai
                let pai = spans[i].parentElement;
                if (pai.tagName === 'STRONG') {
                    pai = pai.parentElement;
                }
                let textoCompleto = pai.textContent.trim();
                return textoCompleto.replace(rotulo, '').trim();
            }
        }
        return "N/A"; // Retorna N/A se não encontrar para não quebrar o código
    }

    var tabelaAlunoInfo = document.getElementById("content").getElementsByTagName("table")[3];

    // --- EXTRAÇÃO ATUALIZADA ---
    var aluno = extrairDadoPorRotulo(tabelaAlunoInfo, "NOME DO ALUNO:");
    var codigo = extrairDadoPorRotulo(tabelaAlunoInfo, "CÓDIGO:");
    var matricula = extrairDadoPorRotulo(tabelaAlunoInfo, "DATA DE MATRÍCULA:");
    var nascimento = extrairDadoPorRotulo(tabelaAlunoInfo, "DATA DE NASCIMENTO:");
    var naturalidade = extrairDadoPorRotulo(tabelaAlunoInfo, "NATURALIDADE:");
    var mae = extrairDadoPorRotulo(tabelaAlunoInfo, "FILIAÇÃO 1:");
    var pai = extrairDadoPorRotulo(tabelaAlunoInfo, "FILIAÇÃO 2:");

    var tabelaResumo = document.getElementById("content").getElementsByTagName("table")[5];
    var faltJust = extrairDadoPorRotulo(tabelaResumo, "Total de Faltas Justificadas(Atestado Médico):");
    if (faltJust === "N/A") faltJust = extrairDadoPorRotulo(tabelaResumo, "Faltas Justificadas:");
    if (faltJust === "N/A") faltJust = "0";

    var spansObs = document.getElementById("content").getElementsByTagName("p")[6].getElementsByTagName("span");
    var obs = spansObs[spansObs.length - 1].textContent.trim();

    output['alunos'][codigo] = { 'notas': {}, 'resultado': '', 'dadosAluno': { 'nome': aluno, 'matricula': matricula, 'totalFaltas': 0, 'faltasJust': faltJust, 'nascimento': nascimento, 'obs': obs, 'naturalidade': naturalidade, 'mae': mae, 'pai': pai } };

    var infos = dadosTurma.split("\n");
    var serie = infos[0].split(">");
    var temp = infos[1].split("TURMA:");
    var turno = temp[0];
    turno = turno.replace("TURNO: ", "");
    temp = temp[1].split("ANO LETIVO:");
    var turma = temp[0];
    var ano = temp[1];

    serie = serie[serie.length - 1];
    turno = turno.trim();
    turma = turma.trim();
    ano = ano.trim();
    serie = serie.trim();

    output["dadosTurma"]["serie"] = serie;
    output["dadosTurma"]["turma"] = turma;
    output["dadosTurma"]["turno"] = turno;
    output["dadosTurma"]["ano"] = ano;
    output["dadosTurma"]["escola"] = escola.split(" - ")[0].trim();
    output["dadosTurma"]["nomeEscola"] = escola.split(" - ")[1].trim();

    // --- CORREÇÃO DA EXTRAÇÃO DA SITUAÇÃO (RESULTADO) ---
    var resPrincipal = extrairDadoPorRotulo(document.getElementById("content").getElementsByTagName("table")[5], "Resultado:");
    if (resPrincipal === "N/A") resPrincipal = extrairDadoPorRotulo(document.getElementById("content").getElementsByTagName("table")[5], "Resultado");
    output['alunos'][codigo]['resultado'] = resPrincipal;

    let result = parseTable(document.getElementById("content").getElementsByTagName("table")[4].outerHTML);

    var compara = 0;
    for (let i = 0; i < result.length; i++) {
        compara = 0;
        let qtdN = result[1].filter(v => String(v).trim() == "N").length;
        let qtdC = result[1].filter(v => String(v).trim() == "C").length;
        let qtdNC = result[1].filter(v => String(v).trim() == "N/C").length;

        compara = result[0].length + result[1].length - qtdN - qtdC - qtdNC;
        compara = Math.floor(compara);

        if (i == 0 || i == 1) {
            continue;
        }

        if (result[i].length == compara) {
            result[i].shift();
        }

        output.alunos[codigo].notas[result[i][0]] = {};
        if (!output['materias'].includes(result[i][0])) {
            output['materias'].push(result[i][0]);
        }

        for (let j = 1; j < result[i].length; j++) {
            output.alunos[codigo].notas[result[i][0]][infoCabecalho[j]] = result[i][j];
            if (infoCabecalho[j] == "TF") {
                output['alunos'][codigo]['dadosAluno']['totalFaltas'] = output['alunos'][codigo]['dadosAluno']['totalFaltas'] + Number(result[i][j]);
            }
        }
    }
    //---------------------------------- roda os demais -------------------------------------
    for (let k = 1; k < tabelas.length; k++) {
        result = parseTable(tabelas[k].getElementsByTagName("table")[4].outerHTML);

        infoCabecalho = pegaCabecalho(tabelas[k].getElementsByTagName("table")[4].getElementsByTagName("tr"));
        infoCabecalho.shift();

        let tabelaAlunoInfoLoop = tabelas[k].getElementsByTagName("table")[3];

        // --- EXTRAÇÃO ATUALIZADA NO LOOP ---
        codigo = extrairDadoPorRotulo(tabelaAlunoInfoLoop, "CÓDIGO:");
        aluno = extrairDadoPorRotulo(tabelaAlunoInfoLoop, "NOME DO ALUNO:");
        matricula = extrairDadoPorRotulo(tabelaAlunoInfoLoop, "DATA DE MATRÍCULA:");
        nascimento = extrairDadoPorRotulo(tabelaAlunoInfoLoop, "DATA DE NASCIMENTO:");
        var naturalidadeLoop = extrairDadoPorRotulo(tabelaAlunoInfoLoop, "NATURALIDADE:");
        var maeLoop = extrairDadoPorRotulo(tabelaAlunoInfoLoop, "FILIAÇÃO 1:");
        var paiLoop = extrairDadoPorRotulo(tabelaAlunoInfoLoop, "FILIAÇÃO 2:");

        var tabelaResumoLoop = tabelas[k].getElementsByTagName("table")[5];
        faltJust = extrairDadoPorRotulo(tabelaResumoLoop, "Total de Faltas Justificadas(Atestado Médico):");
        if (faltJust === "N/A") faltJust = extrairDadoPorRotulo(tabelaResumoLoop, "Faltas Justificadas:");
        if (faltJust === "N/A") faltJust = "0";

        let spansObsLoop = tabelas[k].getElementsByTagName("p")[6].getElementsByTagName("span");
        obs = spansObsLoop[spansObsLoop.length - 1].textContent.trim();

        if (output['alunos'][codigo]) { } else {
            output['alunos'][codigo] = { 'notas': {}, 'resultado': '', 'dadosAluno': { 'nome': aluno, 'matricula': matricula, 'totalFaltas': 0, 'faltasJust': faltJust, 'nascimento': nascimento, 'obs': obs, 'naturalidade': naturalidadeLoop, 'mae': maeLoop, 'pai': paiLoop } };
        }
        compara = 0;
        for (let i = 0; i < result.length; i++) {
            let qtdN = result[1].filter(v => String(v).trim() == "N").length;
            let qtdC = result[1].filter(v => String(v).trim() == "C").length;
            let qtdNC = result[1].filter(v => String(v).trim() == "N/C").length;

            compara = result[0].length + result[1].length - qtdN - qtdC - qtdNC;
            compara = Math.floor(compara);

            if (i == 0 || i == 1) {
                continue;
            }
            compara = Math.floor(compara);
            if (result[i].length == compara) {
                result[i].shift();
            }

            // --- CORREÇÃO DA EXTRAÇÃO DA SITUAÇÃO (RESULTADO) NO LOOP ---
            let resLoop = extrairDadoPorRotulo(tabelas[k].getElementsByTagName("table")[5], "Resultado:");
            if (resLoop === "N/A") resLoop = extrairDadoPorRotulo(tabelas[k].getElementsByTagName("table")[5], "Resultado");
            output['alunos'][codigo]['resultado'] = resLoop;

            output.alunos[codigo].notas[result[i][0]] = {};
            if (!output['materias'].includes(result[i][0])) {
                output['materias'].push(result[i][0]);
            }
            for (let j = 1; j < result[i].length; j++) {
                output.alunos[codigo].notas[result[i][0]][infoCabecalho[j]] = result[i][j];

                if (infoCabecalho[j] == "TF") {
                    output['alunos'][codigo]['dadosAluno']['totalFaltas'] = output['alunos'][codigo]['dadosAluno']['totalFaltas'] + Number(result[i][j]);
                }
            }
        }
    }

    return output;
}
function MapaDeNotas(dataArray, item, titulo) {
    // Abrir uma nova janela
    var windowFeatures = 'width=${screenWidth},height=${screenHeight}';
    var novaJanela = window.open('', '_blank', windowFeatures);

    let porcentagemDisciplina = [];
    var stringas = ['AVC', 'INT', 'BAS', '-'];
    var corStringas = { 'AVC': '#baf235', 'INT': '#f2a735', 'BAS': '#f72525', '-': '#919bab' };
    var corNotas = ['#f72525', '#f72525', '#f72525', '#f73e25', '#f73e25', '#f73e25', '#b3f538', '#b3f538', '#94f51d', '#94f51d', '#94f51d'];
    var resultadoStringas = ['TRANSF. ESCOLA - MAT. PROGRE. PARC.', 'TRANSF. ESCOLA - MAT. EXTRAORD.', 'RECLASSIFICADO', 'APROVADO', 'REPROVADO', 'REPROVADO POR FALTA', 'TRANSFERIDO DA ESCOLA', 'TRANSFERIDO DA TURMA', 'PROGRESSÃO PARCIAL', 'MATRÍCULA EXTRAORDINÁRIA', 'AFASTADO POR DESISTÊNCIA', 'EM PROGRESSÃO'];
    var corResultado = { 'TRANSF. ESCOLA - MAT. PROGRE. PARC.': '#919bab', 'TRANSF. ESCOLA - MAT. EXTRAORD.': '#919bab', 'RECLASSIFICADO': '#919bab', 'AFASTADO POR DESISTÊNCIA': '#f28e30', 'MATRÍCULA EXTRAORDINÁRIA': '#d9d168', 'APROVADO': '#5665db', 'REPROVADO': '#cc5718', 'REPROVADO POR FALTA': '#cc5718', 'TRANSFERIDO DA ESCOLA': '#919bab', 'TRANSFERIDO DA TURMA': '#919bab', 'PROGRESSÃO PARCIAL': '#6cbfcc', 'EM PROGRESSÃO': '#6cbfcc' }

    var tabelaHTML = `
  <style type="text/css">
    th.rotate { height: 280px; white-space: nowrap; }
    th.rotate > div { transform: translate(0px, 120px) rotate(270deg); width: 20px; }
    thead { display: table-header-group; }
  </style>
`;


    tabelaHTML += '<h3 style="text-align:center;">' + titulo + ' - ' + dataArray.dadosTurma.turma + ' ' + dataArray.dadosTurma.turno + '</h3>';

    tabelaHTML += '<table border="1"><thead><tr>';
    tabelaHTML += '<th>Codigo</th><th>nome</th><th>Situa.</th>';


    for (var i = 0; i < dataArray.materias.length; i++) {
        porcentagemDisciplina.push(0);

        var t = '';
        if (dataArray.materias[i].length > 21) {
            t = dataArray.materias[i].substring(0, 21) + '...';
        } else {
            t = dataArray.materias[i];
        }

        tabelaHTML += '<th class="rotate"><div><span>' + t + '</span></div></th>';



    }
    tabelaHTML += '<th class="rotate"><div><span>Total Faltas confimadas</span></div></th>';
    tabelaHTML += '<th class="rotate"><div><span>Qtde. Notas abaixo da média</span></div></th>';
    tabelaHTML += '</tr></thead><tbody>';



    Object.keys(dataArray.alunos)
        .forEach(function eachKey(cod) {//console.log(dataArray.alunos[cod]);
            var faltaTotal = 0;
            tabelaHTML += '<tr>';
            tabelaHTML += '<td>' + cod + '</td>';
            tabelaHTML += '<td>' + dataArray.alunos[cod].dadosAluno.nome + '</td>';
            var corRes = 'white';
            if (resultadoStringas.includes(dataArray.alunos[cod].resultado)) {
                //alert('foi');
                corRes = corResultado[dataArray.alunos[cod].resultado];
            } else { corRes = 'white'; }

            let qtdeVermelha = 0;

            tabelaHTML += '<td style="text-align:center;background-color: ' + corRes + '">' + dataArray.alunos[cod].resultado + '</td>';
            var not = 0; var cor = '';
            for (var i = 0; i < dataArray.materias.length; i++) {
                var Valor = '';//console.log(dataArray.alunos[cod].notas[dataArray.materias[i]]);
                if (dataArray.alunos[cod].notas[dataArray.materias[i]] == undefined) {
                    Valor = '-';
                } else {
                    faltaTotal += Number(dataArray.alunos[cod].notas[dataArray.materias[i]].TF);
                    if (dataArray.alunos[cod].notas[dataArray.materias[i]][item] == undefined) {
                        Valor = '-';
                    } else {
                        Valor = dataArray.alunos[cod].notas[dataArray.materias[i]][item];


                    }
                    //console.log(item,  dataArray.alunos[cod].notas[dataArray.materias[i]]['N1']   );
                }


                if (stringas.includes(Valor)) {
                    cor = corStringas[Valor];
                    not = Valor;
                } else {
                    var cc = parseFloat(Valor);
                    not = cc.toFixed(1);
                    cc = Math.round(cc);
                    cor = corNotas[cc];

                    if (cc < 6) {
                        qtdeVermelha++;
                        porcentagemDisciplina[i]++;
                    }
                }


                tabelaHTML += '<td style="text-align:center;background-color: ' + cor + '">' + Valor + '</td>';
            }
            tabelaHTML += '<td style="text-align:center;background-color: ' + 'white' + '">' + (faltaTotal - Number(dataArray.alunos[cod].dadosAluno.faltasJust)) + '</td>';

            let corQtdeVermelha = 'white';
            if (qtdeVermelha > 0 && qtdeVermelha <= 4) { corQtdeVermelha = 'yellow'; }
            if (qtdeVermelha > 4) { corQtdeVermelha = 'red'; }

            tabelaHTML += '<td style="text-align:center;background-color: ' + corQtdeVermelha + '">' + (qtdeVermelha) + '</td>';
            tabelaHTML += '</tr>';
        });

    const porcentagens = porcentagemDisciplina.map(valor => Math.round((valor / Object.keys(dataArray.alunos).length) * 100) + "%");

    console.log(porcentagens);
    tabelaHTML += '<td style="text-align:center;">%</td>';
    tabelaHTML += '<td>Porcentagem de notas abaixo da média</td>';
    tabelaHTML += '<td style="text-align:center;">por disciplina</td>';
    for (const p of porcentagens) {
        //console.log(p);
        tabelaHTML += '<td style="text-align:center;background-color: ' + 'white' + '">' + p + '</td>';
    }

    tabelaHTML += '</tbody></table>';

    // Adicionar tabela ao conteúdo da nova janela
    novaJanela.document.write(tabelaHTML);







}
function MapaDeTodasNotas(dataArray) {
    // Abrir uma nova janela
    var windowFeatures = 'width=${screenWidth},height=${screenHeight}';
    var novaJanela = window.open('', '_blank', windowFeatures);


    var stringas = ['AVC', 'INT', 'BAS', '-'];
    var corStringas = { 'AVC': '#baf235', 'INT': '#f2a735', 'BAS': '#f72525', '-': '#919bab' };
    var corNotas = ['#f72525', '#f72525', '#f72525', '#f72525', '#f72525', '#f73e25', '#f2a735', '#b3f538', '#b3f538', '#baf235', '#94f51d'];


    var tabelaHTML = `
  <style type="text/css">
    th.rotate { height: 280px; white-space: nowrap; }
    th.rotate > div { transform: translate(0px, 120px) rotate(270deg); width: 20px; }
    thead { display: table-header-group; }
  </style>
`;


    tabelaHTML += '<h3 style="text-align:center;"> Notas de todos os bimestres - ' + dataArray.dadosTurma.turma + ' ' + dataArray.dadosTurma.turno + '</h3>';

    tabelaHTML += '<table border="1"><thead><tr>';
    tabelaHTML += '<th>Codigo</th><th>nome</th><th>Situa.</th><th>Bim.</th>';





    for (var i = 0; i < dataArray.materias.length; i++) {
        var t = '';
        if (dataArray.materias[i].length > 21) {
            t = dataArray.materias[i].substring(0, 21) + '...';
        } else {
            t = dataArray.materias[i];
        }

        tabelaHTML += '<th class="rotate"><div><span>' + t + '</span></div></th>';
    }

    tabelaHTML += '<th class="rotate"><div><span>Total Faltas confirmadas</span></div></th>';
    tabelaHTML += '</tr></thead><tbody>';

    function formatarCelulaNota(valor, isRecomposicao) {
        if (isRecomposicao && (valor === '-' || valor === '' || valor === undefined)) {
            return '<td style="text-align:center;background-color: white"></td>';
        }

        var cor = 'white';
        if (stringas.includes(valor)) {
            cor = corStringas[valor];
        } else {
            var cc = parseFloat(String(valor).replace(',', '.'));
            cc = Math.floor(cc);
            cor = corNotas[cc] || 'white';
        }

        return '<td style="text-align:center;background-color: ' + cor + '">' + valor + '</td>';
    }

    function parseNotaNumerica(valor) {
        if (valor === undefined || valor === null) return null;
        var texto = String(valor).trim().replace(',', '.');
        if (texto === '' || texto === '-') return null;
        var num = Number(texto);
        return isNaN(num) ? null : num;
    }

    function calcularSomaComRecomposicao(notasMateria) {
        if (!notasMateria) return { temNota: false, soma: 0 };

        var n1 = parseNotaNumerica(notasMateria.N1);
        var n2 = parseNotaNumerica(notasMateria.N2);
        var nr1 = parseNotaNumerica(notasMateria.NR1);
        var n3 = parseNotaNumerica(notasMateria.N3);
        var n4 = parseNotaNumerica(notasMateria.N4);
        var nr2 = parseNotaNumerica(notasMateria.NR2);

        if (nr1 !== null) {
            if (n1 !== null && n1 < 6 && nr1 > n1) n1 = nr1;
            if (n2 !== null && n2 < 6 && nr1 > n2) n2 = nr1;
        }
        if (nr2 !== null) {
            if (n3 !== null && n3 < 6 && nr2 > n3) n3 = nr2;
            if (n4 !== null && n4 < 6 && nr2 > n4) n4 = nr2;
        }

        var notas = [n1, n2, n3, n4];
        var soma = 0;
        var temNota = false;
        for (var idx = 0; idx < notas.length; idx++) {
            if (notas[idx] !== null) {
                soma += notas[idx];
                temNota = true;
            }
        }
        return { temNota: temNota, soma: soma };
    }

    var linhasAluno = [
        { rotulo: '1ºbim', chave: 'N1', tipo: 'bim' },
        { rotulo: '2ºbim', chave: 'N2', tipo: 'bim' },
        { rotulo: '1ºRec', chave: 'NR1', tipo: 'rec' },
        { rotulo: '3ºbim', chave: 'N3', tipo: 'bim' },
        { rotulo: '4ºbim', chave: 'N4', tipo: 'bim' },
        { rotulo: '2ºRec', chave: 'NR2', tipo: 'rec' },
        { rotulo: 'Média', chave: 'MA', tipo: 'media' },
        { rotulo: 'MF', chave: 'MF', tipo: 'mf' },
        { rotulo: 'P/Aprov.', tipo: 'aprov' }
    ];

    var codigosOrdenados = Object.keys(dataArray.alunos).sort(function (a, b) {
        var nomeA = (dataArray.alunos[a].dadosAluno.nome || '').trim();
        var nomeB = (dataArray.alunos[b].dadosAluno.nome || '').trim();
        return nomeA.localeCompare(nomeB, 'pt', { sensitivity: 'base' });
    });

    codigosOrdenados.forEach(function eachKey(cod) {
        var faltaTotal = 0;
        for (var m = 0; m < dataArray.materias.length; m++) {
            var notasMat = dataArray.alunos[cod].notas[dataArray.materias[m]];
            if (notasMat !== undefined && notasMat.TF !== undefined && !isNaN(notasMat.TF)) {
                faltaTotal += Number(notasMat.TF);
            }
        }

        var spawn = 'rowspan="' + linhasAluno.length + '"';

        for (var l = 0; l < linhasAluno.length; l++) {
            var linha = linhasAluno[l];
            tabelaHTML += '<tr>';

            if (l === 0) {
                tabelaHTML += '<td ' + spawn + ' >' + cod + '</td>';
                tabelaHTML += '<td ' + spawn + '>' + dataArray.alunos[cod].dadosAluno.nome + '</td>';
                tabelaHTML += '<td ' + spawn + '>' + dataArray.alunos[cod].resultado + '</td>';
            }

            tabelaHTML += '<td>' + linha.rotulo + '</td>';

            if (linha.tipo === 'bim' || linha.tipo === 'rec') {
                for (var i = 0; i < dataArray.materias.length; i++) {
                    var notasMateria = dataArray.alunos[cod].notas[dataArray.materias[i]];
                    var Valor = (notasMateria == undefined || notasMateria[linha.chave] == undefined)
                        ? '-'
                        : notasMateria[linha.chave];

                    tabelaHTML += formatarCelulaNota(Valor, linha.tipo === 'rec');
                }
            } else if (linha.tipo === 'media' || linha.tipo === 'mf') {
                for (var t = 0; t < dataArray.materias.length; t++) {
                    var notasMatMedia = dataArray.alunos[cod].notas[dataArray.materias[t]];
                    var valorColuna = (notasMatMedia == undefined || notasMatMedia[linha.chave] == undefined || String(notasMatMedia[linha.chave]).trim() === '')
                        ? '-'
                        : notasMatMedia[linha.chave];

                    tabelaHTML += '<td style="text-align:center;background-color: lightblue ">' + valorColuna + '</td>';
                }
            } else {
                for (var u = 0; u < dataArray.materias.length; u++) {
                    var notasMatAprov = dataArray.alunos[cod].notas[dataArray.materias[u]];
                    var resumoAprov = calcularSomaComRecomposicao(notasMatAprov);

                    if (!resumoAprov.temNota) {
                        tabelaHTML += '<td style="text-align:center;background-color: lightblue ">-</td>';
                    } else {
                        var mediaApr = 24 - resumoAprov.soma;
                        if (mediaApr <= 0) {
                            tabelaHTML += '<td style="text-align:center;background-color: lightblue ">AP</td>';
                        } else {
                            tabelaHTML += '<td style="text-align:center;background-color: lightblue ">' + mediaApr.toFixed(2) + '</td>';
                        }
                    }
                }
            }

            if (l === 0) {
                tabelaHTML += '<td ' + spawn + ' style="text-align:center;background-color: white">' + (faltaTotal - Number(dataArray.alunos[cod].dadosAluno.faltasJust)) + '</td>';
            }

            tabelaHTML += '</tr>';
        }
    });





    tabelaHTML += '</tbody></table>';

    // Adicionar tabela ao conteúdo da nova janela
    novaJanela.document.write(tabelaHTML);







}
function semNotas(bim, dataArray) {

    var arrayOutput = {};


    Object.keys(dataArray.alunos).forEach(function (key) {
        //console.log(key + ': ' + pessoa[key]);
        if (dataArray.alunos[key].resultado == "CURSANDO") {
            //arrayOutput[key+' - '+dataArray.alunos[key].dadosAluno.nome] = '';
            Object.keys(dataArray.alunos[key].notas).forEach(function (keyM) {
                //console.log(keyM + ': ' + dataArray.alunos[key].notas[keyM]);
                for (var i = 1; i <= bim; i++) {
                    if (dataArray.alunos[key].notas[keyM]['N' + i] == "-") {

                        if (arrayOutput[key + ' - ' + dataArray.alunos[key].dadosAluno.nome] === undefined) {
                            arrayOutput[key + ' - ' + dataArray.alunos[key].dadosAluno.nome] = '';
                        }

                        arrayOutput[key + ' - ' + dataArray.alunos[key].dadosAluno.nome] = arrayOutput[key + ' - ' + dataArray.alunos[key].dadosAluno.nome] + `- ${keyM}: ${i}º bimestre sem nota<br>`;


                    }
                }

            });

        }
    });

    // Abrir uma nova janela
    var windowFeatures = 'width=${screenWidth},height=${screenHeight}';
    var novaJanela = window.open('', '_blank', windowFeatures);
    var turmaUnica = dataArray.dadosTurma.turma + ' - ' + dataArray.dadosTurma.turno;
    var semNotaHTML = `<h1>${turmaUnica}</h1><h2>Alunos sem lançamentos de nota até o ${bim}º bimestre</h2>`;
    console.log(arrayOutput);
    if (Object.keys(arrayOutput).length === 0) {
        semNotaHTML = semNotaHTML + `<h5>Sem problemas de lançamentos de notas identificadas! </h5>`;
    }
    Object.keys(arrayOutput).forEach(function (key) {
        //console.log(key + ': ' + arrayOutput[key]);
        semNotaHTML = semNotaHTML + `<h5>${key}</h5><span>${arrayOutput[key]}</span>`;
    });
    // Adicionar tabela ao conteúdo da nova janela
    //console.log(semNotaHTML);
    novaJanela.document.write(semNotaHTML);
}


function migrarNotas(bim, dataArray) {

    var stringOutput = '{';
    var notaB = '';

    Object.keys(dataArray.alunos).forEach(function (key) {
        //console.log(dataArray.alunos[key].notas);

        //if(dataArray.alunos[key].resultado == "CURSANDO"){
        //arrayOutput[key+' - '+dataArray.alunos[key].dadosAluno.nome] = '';
        Object.keys(dataArray.alunos[key].notas).forEach(function (keyM) {
            console.log(keyM + ': ', 'N' + bim, dataArray.alunos[key].notas[keyM]['N' + bim]);
            //for (var i = 1; i <= bim; i++) {
            if (dataArray.alunos[key].notas[keyM]['N' + bim] != "-" && dataArray.alunos[key].notas[keyM]['N' + bim] != undefined) {
                notaB = dataArray.alunos[key].notas[keyM]['N' + bim].replace(".", ",");

                stringOutput = stringOutput + "'" + keyM + "':'" + notaB + "',";

                //arrayOutput[key+' - '+dataArray.alunos[key].dadosAluno.nome]= arrayOutput[key+' - '+dataArray.alunos[key].dadosAluno.nome]+ `- ${keyM}: ${i}º bimestre sem nota<br>`;


            }
            //}

        });

        //}
    });

    stringOutput = stringOutput + "}";
    stringOutput = stringOutput.replace(",}", "}");
    console.log(stringOutput);

    // Cria um elemento de texto temporário para copiar
    const tempInput = document.createElement("textarea");
    tempInput.value = stringOutput;
    document.body.appendChild(tempInput);
    tempInput.select();
    tempInput.setSelectionRange(0, 99999); // Para dispositivos móveis
    try {
        document.execCommand("copy");
        alert("Notas Copiadas - Agora cole no lançamento de notas usando outro sript");
    } catch (err) {
        console.error('Erro ao copiar: ', err);
    }


}

function gerarPCA(dataArray, nome) {
    // Abrir uma nova janela
    var windowFeatures = 'width=${screenWidth},height=${screenHeight}';
    var novaJanela = window.open('', '_blank', windowFeatures);
    var escola = dataArray.dadosTurma.nomeEscola;
    var turma = dataArray.dadosTurma.turma;
    var turno = dataArray.dadosTurma.turno;
    var serie = dataArray.dadosTurma.serie;

    var tabelaHTML = `
  <!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Plano de Recomposição</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 40px;
    }
    h1, h2, h3, h4 {
      text-align: center;
      margin: 4px 0;
    }
    .titulo {
      margin-top: 30px;
      text-align: center;
      font-weight: bold;
      font-size: 18px;
    }
    .subtitulo {
      text-align: center;
      font-size: 16px;
      margin-bottom: 20px;
    }
    .info {
      margin: 20px 0;
      font-size: 13px;
    }
    table, th, td {
      border: 1px solid black;
      border-collapse: collapse;
      padding: 8px;
      font-size: 11px;
    }
    table {
      width: 100%;
      margin-bottom: 20px;
    }
    .assinaturas {
      display: flex;
      justify-content: space-around;
      margin-top: 40px;
    }
    .assinatura {
      text-align: center;
      width: 30%;
    }
    .assinatura div {
      border-top: 1px solid #000;
      margin-top: 60px;
    }
    .assinatura-centro {
      text-align: center;
      width: 100%;
      margin-top: 60px;
    }
    .assinatura-centro div {
      border-top: 1px solid #000;
      width: 50%;
      margin: 0 auto;
      margin-top: 60px;
    }
    .final {
      margin-top: 40px;
      font-size: 14px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div style="text-align: center;">
    <img alt="" src="http://sigeduca.seduc.mt.gov.br/geral/imagem/BRASAO.jpg" width="55" height="46">
  </div>

  <h2>Governo de Mato Grosso</h2>
  <h3>SECRETARIA DE ESTADO DE EDUCAÇÃO</h3>
  <h4>SAGR — Secretaria Adjunta de Gestão Regional</h4>
  <h4>SAGE — Secretaria Adjunta de Gestão Educacional</h4>

  <div class="titulo">ANEXO I</div>
  <div class="subtitulo">Plano de Recomposição da Aprendizagem e Compensação de Ausências</div>

  <div class="info">
    Unidade Escolar: <strong>${escola}</strong><br>
    Estudante: <strong>${nome}</strong> &nbsp;&nbsp; ano/série: <strong>${serie} - ${turma}</strong> &nbsp;&nbsp; Turno: <strong>${turno}</strong><br><br>
    Período de compensação da ausência (período que o estudante faltou):<br>
    Data de início: ___/___/______ até a data ___/___/______<br><br>
    Atividades Desenvolvidas:
  </div>

  <table>
    <thead>
      <tr>
        <th>Data</th>
        <th>Componente Curricular</th>
        <th>Habilidade/Objeto de conhecimento em defasagem de aprendizagem diagnosticadas</th>
        <th>Atividade de recomposição realizada</th>
        <th>Observação</th>
      </tr>
    </thead>
    <tbody>
      <tr>
`;





    for (var i = 0; i < dataArray.materias.length; i++) {

        var t = '';
        if (dataArray.materias[i].length > 21) {
            t = dataArray.materias[i].substring(0, 21) + '...';
        } else {
            t = dataArray.materias[i];
        }
        tabelaHTML += `<tr>
        <td></td><td>${t}</td><td></td><td></td><td></td>
      </tr>`;


    }


    tabelaHTML += `</tbody>
  </table>

  <table>
    <tr>
      <th>AVALIAÇÃO (considerando o período de ausências)</th>
    </tr>
    <tr>
      <td>
        (  ) o estudante, neste período, realizou as atividades propostas, porém necessita de continuidade no trabalho com as habilidades indicadas;<br><br>
        (  ) o estudante, neste período, realizou as atividades propostas e consolidou as habilidades;<br><br>
        (  ) o estudante não realizou as atividades propostas.
      </td>
    </tr>
  </table>

  <span><strong>Validação:</strong></span>

  <div class="assinaturas">
    <div class="assinatura">
      <div></div>
      Professor Regente <br> Componente Curricular
    </div>
    <div class="assinatura">
      <div></div>
      Professor Regente <br> Componente Curricular
    </div>
    <div class="assinatura">
      <div></div>
      Professor Regente <br> Componente Curricular
    </div>
  </div>

  <div class="assinatura-centro">
    <div></div>
    Coordenador(a) Pedagógico(a)
  </div>

  <div class="final">
    Justificativa inserida no sistema SigEduca em ___/___/______ <br><br>
    Validado pelo Conselho de Classe em ___/___/______
  </div>

</body>
</html>
`;



    // Adicionar tabela ao conteúdo da nova janela
    novaJanela.document.write(tabelaHTML);

}


function removeTransf(dataArray) {

    var stringOutput = '{';
    var notaB = '';
    var result;
    var tabelas = $('[id=content]');
    for (let k = 0; k < tabelas.length; k++) {
        if (tabelas[k].getElementsByTagName("table")[5].getElementsByTagName("span")[17].textContent.trim() == "TRANSFERIDO DA ESCOLA" || tabelas[k].getElementsByTagName("table")[5].getElementsByTagName("span")[17].textContent.trim() == "TRANSFERIDO DA TURMA") {
            console.log(tabelas[k]);
            // Remove a primeira div
            var primeiraDiv = tabelas[k];


            // Remove a próxima div (se existir)
            let proximaDiv = primeiraDiv.nextElementSibling;
            console.log(proximaDiv);
            proximaDiv.remove();
            if (proximaDiv && proximaDiv.tagName == 'div') {
                console.lgo('foi');
                //proximaDiv.remove();
            }

            // Remove o próximo <br> (se existir)
            let proximoElemento = primeiraDiv.nextElementSibling;
            console.log(proximoElemento);
            proximoElemento.remove();
            if (proximoElemento && proximoElemento.tagName == 'br') {
                //proximoElemento.remove();
                console.lgo('foi');
            }
            primeiraDiv.remove();
        }


    }

    alert("Fichas de alunos transferidos de turma e de escola removidos");
}

function gerarBoletim(dataArray, bimestre) {
    var windowFeatures = `width=${screen.width},height=${screen.height}`;
    var novaJanela = window.open('', '_blank', windowFeatures);

    // Converte o bimestre selecionado para número para fazer o loop de progressão
    var bimInt = parseInt(bimestre);

    // Gera o HTML dos cabeçalhos intercalados: Nota e Faltas de cada bimestre lado a lado
    var colunasInterCalHeader = '';
    for (var b = 1; b <= bimInt; b++) {
        colunasInterCalHeader += `<th>${b}º Bimestre</th><th>Faltas ${b}º Bim</th>`;
    }

    var html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
        <meta charset="UTF-8">
        <title>Boletins - Acumulado até o ${bimestre}º Bimestre</title>
        <style>
            /* Estilo da página para simular um fundo de leitor de PDF */
            body {
                font-family: Arial, sans-serif;
                margin: 0;
                padding: 0;
                background: #525659;
            }

            /* Define o tamanho oficial da página de impressão como A4 */
            @page {
                size: A4 portrait;
                margin: 10mm;
            }

            /* Container configurado para o tamanho exato de uma folha A4 na tela */
            .boletim-container {
                background: #fff;
                border: 2px solid #000;
                padding: 15mm;
                margin: 10mm auto;
                width: 210mm;      /* Largura A4 */
                min-height: 277mm; /* Altura aproximada descontando margens */
                box-sizing: border-box;
                page-break-after: always; /* Força quebra de página */
                position: relative;
            }

            /* Regras específicas que são ativadas apenas na hora de imprimir (Ctrl+P) */
            @media print {
                body { background: #fff; }
                .boletim-container {
                    margin: 0;
                    width: 100%;
                    min-height: auto;
                    page-break-after: always;
                    page-break-inside: avoid;
                }
            }

            /* Evita uma página em branco extra no final do documento */
            .boletim-container:last-of-type {
                page-break-after: auto;
            }

            .cabecalho { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
            .cabecalho h2 { margin: 5px 0; font-size: 20px; }
            .cabecalho h3 { margin: 5px 0; font-size: 14px; font-weight: normal; }
            .identificacao { margin-bottom: 15px; font-size: 14px; background-color: #f9f9f9; padding: 10px; border: 1px solid #ccc; }

            /* Tabela um pouco mais compacta para caber todas as matérias e colunas */
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #000; padding: 6px; text-align: center; font-size: 12px; }
            th { background-color: #e0e0e0; font-weight: bold; }
            .text-left { text-align: left; }

            .assinaturas { margin-top: 40px; display: flex; justify-content: space-around; text-align: center; font-size: 13px; }
            .assinatura-box { width: 40%; }
            .linha-assinatura { border-top: 1px solid #000; margin-top: 40px; margin-bottom: 5px; }
            .data-box { margin-top: 20px; text-align: right; font-size: 13px; font-weight: bold; padding-right: 20px; }
            .observacao-box { margin-top: 10px; margin-bottom: 10px; font-size: 12px; padding: 6px 10px; border-left: 3px solid #555; background-color: #f5f5f5; }
        </style>
    </head>
    <body>
    `;

    // Itera sobre cada aluno no array
    Object.keys(dataArray.alunos).forEach(function (cod) {
        var aluno = dataArray.alunos[cod];
        var nomeAluno = aluno.dadosAluno.nome;

        html += `
        <div class="boletim-container">
            <div class="cabecalho">
                <h2>${dataArray.dadosTurma.nomeEscola || 'ESCOLA ESTADUAL'}</h2>
                <h3>Turma: ${dataArray.dadosTurma.turma} | Turno: ${dataArray.dadosTurma.turno} | Ano Letivo: ${dataArray.dadosTurma.ano}</h3>
                <h2>Boletim Escolar - Até o ${bimestre}º Bimestre</h2>
            </div>

            <div class="identificacao">
                <strong>Código:</strong> ${cod} &nbsp;&nbsp;&nbsp;&nbsp; <strong>Aluno(a):</strong> ${nomeAluno} &nbsp;&nbsp;&nbsp;&nbsp; <strong>Data de Matrícula:</strong> ${aluno.dadosAluno.matricula || '-'}
            </div>

            <table>
                <thead>
                    <tr>
                        <th class="text-left">Componente Curricular</th>
                        ${colunasInterCalHeader}
                    </tr>
                </thead>
                <tbody>
        `;

        // Itera sobre as matérias do aluno
        for (var i = 0; i < dataArray.materias.length; i++) {
            var materia = dataArray.materias[i];

            // Gera células intercaladas: Nota do bimestre seguida imediatamente de Faltas do mesmo bimestre
            var colunasInterCalRow = '';
            for (var b = 1; b <= bimInt; b++) {
                var notaBimestre = '-';
                if (aluno.notas[materia] && aluno.notas[materia]['N' + b] !== undefined) {
                    notaBimestre = aluno.notas[materia]['N' + b];
                }
                var faltasBim = '-';
                if (aluno.notas[materia] && aluno.notas[materia]['F' + b] !== undefined) {
                    faltasBim = aluno.notas[materia]['F' + b];
                }
                colunasInterCalRow += `<td>${notaBimestre}</td><td>${faltasBim}</td>`;
            }

            html += `
                <tr>
                    <td class="text-left">${materia}</td>
                    ${colunasInterCalRow}
                </tr>
            `;
        }

        html += `
                </tbody>
            </table>

            <div class="observacao-box">
                Total de Faltas Justificadas(Atestado Médico): <strong>${aluno.dadosAluno.faltasJust || '0'}</strong>
            </div>

            <div class="data-box">
                Data: ___/___/_______
            </div>

            <div class="assinaturas">
                <div class="assinatura-box">
                    <div class="linha-assinatura"></div>
                    Assinatura do Responsável
                </div>
                <div class="assinatura-box">
                    <div class="linha-assinatura"></div>
                    Assinatura da Coordenação/Secretaria
                </div>
            </div>
        </div>
        `;
    });

    html += `
    </body>
    </html>
    `;

    novaJanela.document.write(html);
    novaJanela.document.close();
}


function gerarLista(dataArray, colunas) {
    // Abrir uma nova janela
    var windowFeatures = `width=${screen.width},height=${screen.height}`;
    var novaJanela = window.open('', '_blank', windowFeatures);

    var tabelaHTML = `
    <style type="text/css">
      thead { display: table-header-group; }
    </style>
  `;

    tabelaHTML += `<h3 style="text-align:center;">${dataArray.dadosTurma.turma} ${dataArray.dadosTurma.turno}</h3>`;
    tabelaHTML += `<table border="1">
    <thead>
      <tr>`;

    // Cria os cabeçalhos dinamicamente de acordo com a seleção
    if (colunas.codigo) tabelaHTML += `<th>Código</th>`;
    if (colunas.nome) tabelaHTML += `<th>Nome</th>`;
    if (colunas.turma) tabelaHTML += `<th>Turma</th>`;
    if (colunas.situacao) tabelaHTML += `<th>Situação</th>`;
    if (colunas.naturalidade) tabelaHTML += `<th>Naturalidade</th>`;
    if (colunas.nascimento) tabelaHTML += `<th>Nascimento</th>`;
    if (colunas.idade) tabelaHTML += `<th>Idade</th>`;
    if (colunas.mae) tabelaHTML += `<th>Mãe</th>`;
    if (colunas.pai) tabelaHTML += `<th>Pai</th>`;
    if (colunas.matricula) tabelaHTML += `<th>Data da Matrícula</th>`;
    if (colunas.dataTransf) tabelaHTML += `<th>Data de Transferência</th>`;

    tabelaHTML += `</tr>
    </thead>
    <tbody>
  `;

    // Ordenar os alunos por nome
    const alunosOrdenados = Object.entries(dataArray.alunos)
        .sort((a, b) => a[1].dadosAluno.nome.localeCompare(b[1].dadosAluno.nome, 'pt', { sensitivity: 'base' }));

    // Gerar linhas da tabela
    alunosOrdenados.forEach(([cod, aluno]) => {
        tabelaHTML += `<tr>`;

        if (colunas.codigo) tabelaHTML += `<td>${cod}</td>`;
        if (colunas.nome) tabelaHTML += `<td>${aluno.dadosAluno.nome}</td>`;
        if (colunas.turma) tabelaHTML += `<td>${dataArray.dadosTurma.turma}</td>`;
        if (colunas.situacao) tabelaHTML += `<td>${aluno.resultado}</td>`;
        if (colunas.naturalidade) tabelaHTML += `<td>${aluno.dadosAluno.naturalidade !== 'N/A' ? aluno.dadosAluno.naturalidade : ''}</td>`;
        if (colunas.nascimento) tabelaHTML += `<td>${aluno.dadosAluno.nascimento}</td>`;

        if (colunas.idade) {
            let nascimento = aluno.dadosAluno.nascimento.trim();
            let hoje = new Date();
            let [diaNasc, mesNasc, anoNasc] = nascimento.split('/').map(Number);

            let idade = hoje.getFullYear() - anoNasc;
            if (
                hoje.getMonth() + 1 < mesNasc ||
                (hoje.getMonth() + 1 === mesNasc && hoje.getDate() < diaNasc)
            ) {
                idade--;
            }
            tabelaHTML += `<td>${idade}</td>`;
        }

        if (colunas.mae) tabelaHTML += `<td>${aluno.dadosAluno.mae !== 'N/A' ? aluno.dadosAluno.mae : ''}</td>`;
        if (colunas.pai) tabelaHTML += `<td>${aluno.dadosAluno.pai !== 'N/A' ? aluno.dadosAluno.pai : ''}</td>`;
        if (colunas.matricula) tabelaHTML += `<td>${aluno.dadosAluno.matricula !== 'N/A' ? aluno.dadosAluno.matricula : ''}</td>`;
        if (colunas.dataTransf) {
            var dataTransfAluno = '';
            if (aluno.resultado && aluno.resultado.trim() === 'TRANSFERIDO DA ESCOLA') {
                var matchDataTransf = (aluno.dadosAluno.obs || '').match(/(\d{2}\/\d{2}\/\d{4})/);
                if (matchDataTransf) dataTransfAluno = matchDataTransf[1];
            }
            tabelaHTML += `<td>${dataTransfAluno}</td>`;
        }

        tabelaHTML += `</tr>`;
    });

    tabelaHTML += `</tbody></table>`;

    // Exibir a tabela
    novaJanela.document.write(tabelaHTML);
}


// ============================================================
// HELPER: Dorme por ms milissegundos
// ============================================================
function sleepTransf(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

// ============================================================
// HELPER: Parseia o DOM do iframe para encontrar a escola atual
// do aluno apos a transferencia da nossa escola.
// Divide resultado em blocos por escola (celulas com padrao
// "DDDDD - NOME", 5 digitos = codigo de escola).
// Procura o bloco mais recente com "MATRICULADO" que nao seja
// nossa escola.
// ============================================================
function parseEscolaAtual(ifrDoc, nossaEscolaCod) {
    try {
        if (!ifrDoc || !ifrDoc.body) return 'Sem resposta do servidor';

        var rows = ifrDoc.querySelectorAll('tr');
        var blocks = [];
        var current = null;

        for (var i = 0; i < rows.length; i++) {
            var tds = rows[i].querySelectorAll('td');
            for (var t = 0; t < tds.length; t++) {
                var txt = tds[t].textContent.trim();

                // Escola: codigo numerico (4-6 digitos) seguido de " - TIPO NOME"
                // O nome da escola sempre comeca com um tipo (EE, EM, EMEF, CEE, etc.)
                // Municipio nao tem esse prefixo (ex: "510760 - RONDONOPOLIS") — sera ignorado.
                // Celulas de Serie/Fase contem ">" — escolas nao contem.
                var mEscola = txt.match(/^(\d{4,6})\s*-\s*(EE|EM|EECM|CEE|CEJA|CEEJA|SENAI|IF|IEE|EEEB|EEB|CEES|APAE)\b/i)
                    && txt.match(/^(\d{4,6})\s*-\s*(.+)$/);
                if (mEscola && txt.length < 120 && !txt.includes('>')) {
                    if (current) blocks.push(current);
                    current = { cod: mEscola[1], nome: txt, temMatriculado: false };
                    break;
                }

                // Detecta situacao "MATRICULADO" exata na celula
                if (txt === 'MATRICULADO' && current) {
                    current.temMatriculado = true;
                }
            }
        }
        if (current) blocks.push(current);

        // Percorre do mais recente para o mais antigo
        for (var j = blocks.length - 1; j >= 0; j--) {
            if (blocks[j].temMatriculado && blocks[j].cod !== nossaEscolaCod) {
                return blocks[j].nome;
            }
        }
        return 'Fora da rede estadual';
    } catch (e) {
        return 'Erro ao analisar: ' + e.message;
    }
}

// ============================================================
// HELPER: Aguarda o iframe terminar de carregar.
// Usa duas estrategias combinadas:
//   1. Evento onload (para submit de formulario)
//   2. Polling de gx_ajax_notification (para AJAX GeneXus)
// ============================================================
function aguardarCarregamentoIframe(iframe, timeoutMs) {
    return new Promise(function (resolve) {
        var resolvido = false;
        var pollId;

        function done() {
            if (resolvido) return;
            resolvido = true;
            clearInterval(pollId);
            iframe.removeEventListener('load', onLoad);
            setTimeout(resolve, 700);
        }

        function onLoad() {
            setTimeout(function () {
                if (resolvido) return;
                try {
                    var notif = iframe.contentWindow.document.getElementById('gx_ajax_notification');
                    if (notif) {
                        var d = iframe.contentWindow.getComputedStyle(notif).display;
                        if (d !== 'none') return;
                    }
                } catch (e) { }
                done();
            }, 300);
        }

        iframe.addEventListener('load', onLoad);

        pollId = setInterval(function () {
            if (resolvido) { clearInterval(pollId); return; }
            try {
                var ifrDoc = iframe.contentWindow.document;
                var notif = ifrDoc.getElementById('gx_ajax_notification');
                if (notif) {
                    var d = ifrDoc.defaultView.getComputedStyle(notif).display;
                    if (d === 'none') done();
                }
            } catch (e) { }
        }, 500);

        setTimeout(done, timeoutMs || 18000);
    });
}

// ============================================================
// HELPER: Carrega HWCMatriculasAluno.aspx?0 no iframe oculto,
// preenche o codigo do aluno, clica em Consultar e retorna
// o nome da escola atual (ou "Fora da rede estadual").
// ============================================================
async function consultarEscolaAtualIframe(iframe, cod, nossaEscolaCod) {
    try {
        iframe.src = 'http://sigeduca.seduc.mt.gov.br/ged/HWCMatriculasAluno.aspx?0';
        await aguardarCarregamentoIframe(iframe, 18000);

        var ifrDoc = iframe.contentWindow.document;

        // Encontra o campo do codigo do aluno
        var inputAluno = ifrDoc.getElementById('vGEDALUCOD') ||
            ifrDoc.querySelector('input[name*="ALUCOD"]') ||
            ifrDoc.querySelector('input[name*="ALUNO"]') ||
            ifrDoc.querySelector('input[type="text"]');

        if (!inputAluno) return 'Erro: campo de aluno nao encontrado';

        inputAluno.value = cod;
        if ('createEvent' in ifrDoc) {
            var evt = ifrDoc.createEvent('HTMLEvents');
            evt.initEvent('change', false, true);
            inputAluno.dispatchEvent(evt);
        } else if (inputAluno.fireEvent) {
            inputAluno.fireEvent('onchange');
        }

        await sleepTransf(400);

        var btnConsultar = ifrDoc.querySelector('.btnConsultar') ||
            ifrDoc.querySelector('input[name="BCONSULTAR"]') ||
            ifrDoc.querySelector('input[value*="Consult"]') ||
            ifrDoc.querySelector('button[class*="consult"]');

        if (!btnConsultar) return 'Erro: botao Consultar nao encontrado';

        var promessaResultado = aguardarCarregamentoIframe(iframe, 22000);
        btnConsultar.click();
        await promessaResultado;

        return parseEscolaAtual(iframe.contentWindow.document, nossaEscolaCod);

    } catch (e) {
        return 'Erro: ' + e.message;
    }
}

// ============================================================
// HELPER: Gera e exibe a janela HTML com o relatorio final
// ============================================================
function mostrarRelatorioTransferidos(dataArray, transferidosOrdenados, resultados) {
    var novaJanela = window.open('', '_blank');
    var turmaLabel = dataArray.dadosTurma.turma + ' ' + dataArray.dadosTurma.turno;

    var linhas = '';
    if (transferidosOrdenados.length === 0) {
        linhas = '<tr><td colspan="6" style="text-align:center;padding:20px;color:#555;">Nenhum aluno com situacao TRANSFERIDO DA ESCOLA encontrado nesta turma.</td></tr>';
    } else {
        transferidosOrdenados.forEach(function (entrada) {
            var cod = entrada[0];
            var aluno = entrada[1];

            var dataTransf = '\u2014';
            var matchData = (aluno.dadosAluno.obs || '').match(/(\d{2}\/\d{2}\/\d{4})/);
            if (matchData) dataTransf = matchData[1];

            var escolaAtual = resultados[cod] || '\u2014';
            var foraRede = (escolaAtual === 'Fora da rede estadual');

            linhas += '<tr>' +
                '<td>' + cod + '</td>' +
                '<td>' + aluno.dadosAluno.nome + '</td>' +
                '<td>' + dataArray.dadosTurma.turma + '</td>' +
                '<td><span class="badge">' + aluno.resultado + '</span></td>' +
                '<td>' + dataTransf + '</td>' +
                '<td class="' + (foraRede ? 'fora-rede' : '') + '">' + escolaAtual + '</td>' +
                '</tr>';
        });
    }

    var html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">' +
        '<title>Alunos Transferidos - ' + turmaLabel + '</title>' +
        '<style>' +
        'body{font-family:Arial,sans-serif;margin:20px;}' +
        'h2{text-align:center;}' +
        'p.sub{text-align:center;color:#555;margin-bottom:10px;}' +
        'table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px;}' +
        'th,td{border:1px solid #888;padding:7px 10px;text-align:left;}' +
        'th{background-color:#2c3e50;color:#fff;}' +
        'tr:nth-child(even){background-color:#f2f2f2;}' +
        '.badge{display:inline-block;background:#919bab;color:#fff;padding:2px 8px;border-radius:4px;font-size:11px;}' +
        '.fora-rede{color:#c0392b;font-style:italic;font-weight:bold;}' +
        '</style></head><body>' +
        '<h2>Alunos Transferidos &mdash; ' + turmaLabel + '</h2>' +
        '<p class="sub">Total: <strong>' + transferidosOrdenados.length + '</strong> aluno(s) com situacao TRANSFERIDO DA ESCOLA</p>' +
        '<table><thead><tr>' +
        '<th>Codigo</th><th>Nome</th><th>Turma</th>' +
        '<th>Situacao</th><th>Data da Transferencia</th><th>Escola Atual</th>' +
        '</tr></thead><tbody>' + linhas + '</tbody></table>' +
        '</body></html>';

    novaJanela.document.write(html);
    novaJanela.document.close();
}

// ============================================================
// FUNCAO PRINCIPAL: gerarTransferidos (versao async)
// Filtra alunos transferidos, consulta escola atual de cada um
// via iframe oculto em HWCMatriculasAluno.aspx?0 e gera relatorio.
// ============================================================
async function gerarTransferidos(dataArray) {
    var nossaEscolaCod = dataArray.dadosTurma.escola;

    var transferidos = Object.entries(dataArray.alunos)
        .filter(function (e) { return (e[1].resultado || '').trim() === 'TRANSFERIDO DA ESCOLA'; })
        .sort(function (a, b) { return a[1].dadosAluno.nome.localeCompare(b[1].dadosAluno.nome, 'pt', { sensitivity: 'base' }); });

    if (transferidos.length === 0) {
        mostrarRelatorioTransferidos(dataArray, transferidos, {});
        return;
    }

    // Painel de progresso
    var painel = document.createElement('div');
    painel.id = 'painelProgressoTransf';
    painel.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#fff;border:2px solid #2c3e50;border-radius:10px;padding:24px 30px;z-index:99999;font-family:Arial,sans-serif;text-align:center;min-width:340px;box-shadow:0 6px 30px rgba(0,0,0,0.35);';
    painel.innerHTML =
        '<h3 style="margin:0 0 12px;color:#2c3e50;font-size:16px;">\uD83D\uDD0D Consultando escola dos transferidos...</h3>' +
        '<p id="progTransfNome" style="color:#555;font-size:13px;margin:6px 0;min-height:18px;"></p>' +
        '<p id="progTransfContador" style="color:#2c3e50;font-weight:bold;font-size:13px;margin:4px 0;">0 / ' + transferidos.length + '</p>' +
        '<progress id="progTransfBar" value="0" max="' + transferidos.length + '" style="width:100%;height:14px;margin-top:8px;"></progress>';
    document.body.appendChild(painel);

    // Iframe oculto
    var iframeId = 'iframeConsultaMatricula';
    var ifrExist = document.getElementById(iframeId);
    if (ifrExist) ifrExist.remove();
    var iframe = document.createElement('iframe');
    iframe.id = iframeId;
    iframe.sandbox = 'allow-scripts allow-same-origin allow-forms';
    iframe.style.cssText = 'position:absolute;width:1px;height:1px;left:-9999px;border:none;visibility:hidden;';
    document.body.appendChild(iframe);

    var resultados = {};
    for (var i = 0; i < transferidos.length; i++) {
        var cod = transferidos[i][0];
        var aluno = transferidos[i][1];

        document.getElementById('progTransfNome').textContent = aluno.dadosAluno.nome;
        document.getElementById('progTransfContador').textContent = (i + 1) + ' / ' + transferidos.length;
        document.getElementById('progTransfBar').value = i + 1;

        resultados[cod] = await consultarEscolaAtualIframe(iframe, cod, nossaEscolaCod);
    }

    iframe.remove();
    painel.remove();

    mostrarRelatorioTransferidos(dataArray, transferidos, resultados);
}


(function () {

    'use strict';
    var infos = coletarDados();
    console.log(infos);

    //criarMenu(infos);
    //MapaDeNotas(infos);

    // Cria o botão do menu
    var menuButton = document.createElement('div');
    menuButton.id = 'floatingMenuButton';
    menuButton.innerHTML = 'Analisar';
    document.body.appendChild(menuButton);

    // Cria o container do menu
    var menuContainer = document.createElement('div');
    menuContainer.id = 'floatingMenuContainer';
    menuContainer.style.display = 'none'; // Inicia escondido
    var subButton;

    var opcaos; var variva;

    //----------- cria opções

    // Mapa de notas ------------------------- -------------------------------------
    var tttt = document.createElement('div');
    tttt.textContent = 'Mapa de notas ⬇️';
    tttt.style.backgroundColor = '#242420';
    tttt.className = "menu-item";
    tttt.addEventListener('click', function () {
        if (optMapaNotas.style.display == 'none') {
            optMapaNotas.style.display = 'block';
            tttt.textContent = 'Mapa de notas ⬆️';
        } else {
            optMapaNotas.style.display = 'none';
            tttt.textContent = 'Mapa de notas ⬇️';
        }
    });
    menuContainer.appendChild(tttt);

    var optMapaNotas = document.createElement('div');
    optMapaNotas.style.display = 'none';

    opcaos = ["Mapa de notas 1º Bimestre", "Mapa de notas 2º Bimestre", "Mapa de notas 3º Bimestre", "Mapa de notas 4º Bimestre", "Mapa de notas finais"];
    variva = ["N1", "N2", "N3", "N4", "MF"];
    for (var i = 0; i < opcaos.length; i++) {
        (function (nome) {
            nome = opcaos[i]; var vvv = variva[i];
            subButton = document.createElement('div');
            subButton.className = "menu-item";
            subButton.textContent = nome;
            subButton.addEventListener('click', function () {
                MapaDeNotas(infos, vvv, nome);
            });
            optMapaNotas.appendChild(subButton);
        })(i);
    }

    // Mapa de todas as notas ----
    subButton = document.createElement('div');
    subButton.className = "menu-item";
    subButton.textContent = 'Mapa de todas as notas';
    subButton.addEventListener('click', function () {
        MapaDeTodasNotas(infos);
    });
    optMapaNotas.appendChild(subButton);

    menuContainer.appendChild(optMapaNotas);
    menuContainer.appendChild(document.createElement('hr'));


    // Boletim Escolar -------------------------------------------------------------
    var menuBoletimBtn = document.createElement('div');
    menuBoletimBtn.textContent = 'Boletim ⬇️';
    menuBoletimBtn.style.backgroundColor = '#242420';
    menuBoletimBtn.className = "menu-item";
    menuBoletimBtn.addEventListener('click', function () {
        if (optBoletim.style.display == 'none') {
            optBoletim.style.display = 'block';
            menuBoletimBtn.textContent = 'Boletim ⬆️';
        } else {
            optBoletim.style.display = 'none';
            menuBoletimBtn.textContent = 'Boletim ⬇️';
        }
    });
    menuContainer.appendChild(menuBoletimBtn);

    var optBoletim = document.createElement('div');
    optBoletim.style.display = 'none';

    var opcaosBoletim = ["Boletim de notas do 1º Bimestre", "Boletim de notas do 2º Bimestre", "Boletim de notas do 3º Bimestre", "Boletim de notas do 4º Bimestre"];
    var varivaBoletim = ["1", "2", "3", "4"];

    for (var b = 0; b < opcaosBoletim.length; b++) {
        (function (nome, vvv) {
            var subBtnB = document.createElement('div');
            subBtnB.className = "menu-item";
            subBtnB.textContent = nome;
            subBtnB.addEventListener('click', function () {
                gerarBoletim(infos, vvv);
            });
            optBoletim.appendChild(subBtnB);
        })(opcaosBoletim[b], varivaBoletim[b]);
    }

    menuContainer.appendChild(optBoletim);
    menuContainer.appendChild(document.createElement('hr'));


    // Alunos sem notas ------------------------- -------------------------------------
    var tttt2 = document.createElement('div');
    tttt2.textContent = 'Alunos sem lançamento de notas ⬇️';
    tttt2.style.backgroundColor = '#242420';
    tttt2.className = "menu-item";
    tttt2.addEventListener('click', function () {
        if (optSemNotas.style.display == 'none') {
            optSemNotas.style.display = 'block';
            tttt2.textContent = 'Alunos sem lançamento de notas ⬆️';
        } else {
            optSemNotas.style.display = 'none';
            tttt2.textContent = 'Alunos sem lançamento de notas ⬇️';
        }
    });
    menuContainer.appendChild(tttt2);

    var optSemNotas = document.createElement('div');
    optSemNotas.style.display = 'none';

    opcaos = ["Sem notas até 1º Bimestre", "Sem notas até 2º Bimestre", "Sem notas até 3º Bimestre", "Sem notas até 4º Bimestre"];
    variva = ["1", "2", "3", "4"];
    for (var j = 0; j < opcaos.length; j++) {
        (function (nome) {
            nome = opcaos[j]; var vvv = variva[j];
            subButton = document.createElement('div');
            subButton.className = "menu-item";
            subButton.textContent = nome;
            subButton.addEventListener('click', function () {
                semNotas(vvv, infos);
            });
            optSemNotas.appendChild(subButton);
        })(j);
    }

    menuContainer.appendChild(optSemNotas);
    menuContainer.appendChild(document.createElement('hr'));

    var qtdeAlunos = Object.keys(infos.alunos).length;

    if (qtdeAlunos >= 1) {
        // opções Secrertario ------------------------- -------------------------------------
        var tttt23 = document.createElement('div');
        tttt23.textContent = 'Migrar notas ⬇️';
        tttt23.style.backgroundColor = '#242420';
        tttt23.className = "menu-item";
        tttt23.addEventListener('click', function () {
            if (optMigrarNotas.style.display == 'none') {
                optMigrarNotas.style.display = 'block';
                tttt23.textContent = 'Migrar notas ⬆️';
            } else {
                optMigrarNotas.style.display = 'none';
                tttt23.textContent = 'Migrar notas ⬇️';
            }
        });
        menuContainer.appendChild(tttt23);

        var optMigrarNotas = document.createElement('div');
        optMigrarNotas.style.display = 'none';

        opcaos = ["Copiar 1º Bimestre", "Copiar 2º Bimestre", "Copiar 3º Bimestre", "Copiar 4º Bimestre"];
        variva = ["1", "2", "3", "4"];
        for (var k = 0; k < opcaos.length; k++) {
            (function (nome) {
                nome = opcaos[k]; var vvv = variva[k];
                subButton = document.createElement('div');
                subButton.className = "menu-item";
                subButton.textContent = nome;
                subButton.addEventListener('click', function () {
                    migrarNotas(vvv, infos);
                });
                optMigrarNotas.appendChild(subButton);
            })(k);
        }

        menuContainer.appendChild(optMigrarNotas);
        menuContainer.appendChild(document.createElement('hr'));

        //----- plano de composição
        const primeiraChave = Object.keys(infos.alunos)[0];
        const nome = infos.alunos[primeiraChave] ? infos.alunos[primeiraChave].dadosAluno.nome : "";

        var tttt25 = document.createElement('div');
        tttt25.textContent = 'Gerar Plano de Recomposição ➡️';
        tttt25.style.backgroundColor = '#242420';
        tttt25.className = "menu-item";
        tttt25.addEventListener('click', function () {
            gerarPCA(infos, nome);
        });
        menuContainer.appendChild(tttt25);

        menuContainer.appendChild(document.createElement('hr'));
        var tttt26 = document.createElement('div');
        tttt26.textContent = 'Remover fichas de alunos transferidos ➡️';
        tttt26.style.backgroundColor = '#242420';
        tttt26.className = "menu-item";
        tttt26.addEventListener('click', function () {
            removeTransf(infos);
            menuContainer.style.display = 'none';
        });
        menuContainer.appendChild(tttt26);

        menuContainer.appendChild(document.createElement('hr'));

        // --- NOVO SUBMENU PARA GERAR LISTA DE ALUNOS ---
        var tttt27 = document.createElement('div');
        tttt27.textContent = 'Gerar lista de alunos ⬇️';
        tttt27.style.backgroundColor = '#242420';
        tttt27.className = "menu-item";

        var optListaAlunos = document.createElement('div');
        optListaAlunos.style.display = 'none';

        tttt27.addEventListener('click', function () {
            if (optListaAlunos.style.display == 'none') {
                optListaAlunos.style.display = 'block';
                tttt27.textContent = 'Gerar lista de alunos ⬆️';
            } else {
                optListaAlunos.style.display = 'none';
                tttt27.textContent = 'Gerar lista de alunos ⬇️';
            }
        });
        menuContainer.appendChild(tttt27);

        // Opções de colunas para o Checkbox
        var colunasOpcoes = [
            { id: 'col_codigo', label: 'Código', key: 'codigo', default: true },
            { id: 'col_nome', label: 'Nome', key: 'nome', default: true },
            { id: 'col_turma', label: 'Turma', key: 'turma', default: true },
            { id: 'col_situacao', label: 'Situação', key: 'situacao', default: false }, // Inicia desmarcado
            { id: 'col_naturalidade', label: 'Naturalidade', key: 'naturalidade', default: true },
            { id: 'col_nascimento', label: 'Nascimento', key: 'nascimento', default: true },
            { id: 'col_idade', label: 'Idade', key: 'idade', default: true },
            { id: 'col_mae', label: 'Mãe', key: 'mae', default: true },
            { id: 'col_pai', label: 'Pai', key: 'pai', default: true },
            { id: 'col_matricula', label: 'Data da Matrícula', key: 'matricula', default: true },
            { id: 'col_data_transf', label: 'Data de Transferência', key: 'dataTransf', default: false }
        ];

        var checkboxes = {};

        // Cria os checkboxes
        colunasOpcoes.forEach(function (opcao) {
            var label = document.createElement('label');
            label.style.display = 'block';
            label.style.padding = '2px 10px';
            label.style.color = '#333'; // Cor escura para contrastar com o fundo claro do menu
            label.style.cursor = 'pointer';
            label.style.fontSize = '14px';

            var cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.id = opcao.id;
            cb.checked = opcao.default;
            cb.style.marginRight = '8px';

            label.appendChild(cb);
            label.appendChild(document.createTextNode(opcao.label));

            optListaAlunos.appendChild(label);
            checkboxes[opcao.key] = cb;
        });

        // Botão para gerar a lista baseada nos checkboxes
        var btnGerarListaCustom = document.createElement('div');
        btnGerarListaCustom.className = "menu-item";
        btnGerarListaCustom.textContent = "✅ GERAR RELATÓRIO";
        btnGerarListaCustom.style.fontWeight = 'bold';
        btnGerarListaCustom.style.textAlign = 'center';
        btnGerarListaCustom.style.marginTop = '8px';
        btnGerarListaCustom.style.borderTop = '1px solid #ccc';
        btnGerarListaCustom.style.paddingTop = '8px';

        btnGerarListaCustom.addEventListener('click', function () {
            var colunasSelecionadas = {
                codigo: checkboxes['codigo'].checked,
                nome: checkboxes['nome'].checked,
                turma: checkboxes['turma'].checked,
                situacao: checkboxes['situacao'].checked,
                naturalidade: checkboxes['naturalidade'].checked,
                nascimento: checkboxes['nascimento'].checked,
                idade: checkboxes['idade'].checked,
                mae: checkboxes['mae'].checked,
                pai: checkboxes['pai'].checked,
                matricula: checkboxes['matricula'].checked,
                dataTransf: checkboxes['dataTransf'].checked
            };

            gerarLista(infos, colunasSelecionadas);
            menuContainer.style.display = 'none'; // Esconde o menu após gerar
        });

        optListaAlunos.appendChild(btnGerarListaCustom);
        menuContainer.appendChild(optListaAlunos);

        menuContainer.appendChild(document.createElement('hr'));

        // --- ALUNOS TRANSFERIDOS ---
        var btnTransferidos = document.createElement('div');
        btnTransferidos.textContent = 'Alunos Transferidos ➡️';
        btnTransferidos.style.backgroundColor = '#242420';
        btnTransferidos.className = "menu-item";
        btnTransferidos.addEventListener('click', function () {
            gerarTransferidos(infos);
            menuContainer.style.display = 'none';
        });
        menuContainer.appendChild(btnTransferidos);
    }

    document.body.appendChild(menuContainer);

    var style = document.createElement('style');
    style.innerHTML = '@media print { #floatingMenuButton { display: none !important; } }';
    document.head.appendChild(style);

    // Estilos CSS do Menu
    var styles = `
        #floatingMenuButton {
            position: fixed;
            top: 10px;
            right: 10px;
            background-color: #3498db;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            cursor: pointer;
            z-index: 1000;
        }
        #floatingMenuContainer {
            position: fixed;
            top: 40px;
            right: 10px;
            background-color: #ecf0f1;
            border: 1px solid #3498db;
            border-radius: 5px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
            z-index: 1000;
            padding: 10px;
        }
        .menu-item {
            padding: 5px 0;
            color: #3498db;
            cursor: pointer;
        }
        .menu-item:hover {
            background-color: #3498db;
            color: white;
            cursor: pointer;
        }
    `;

    var styleSheet = document.createElement('style');
    styleSheet.type = 'text/css';
    styleSheet.innerText = styles;
    document.head.appendChild(styleSheet);

    // Adiciona evento de clique no botão do menu principal
    menuButton.addEventListener('click', function () {
        if (menuContainer.style.display === 'none') {
            menuContainer.style.display = 'block';
        } else {
            menuContainer.style.display = 'none';
        }
    });

})();