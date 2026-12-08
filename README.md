# Ficha Individual Analítica — Sigeduca (Fork)

UserScript para Tampermonkey com ferramentas de análise, relatórios, boletim e conferência da **Ficha Individual** do sistema GPE/Sigeduca (SEDUC-MT).

> **Créditos:** Este repositório é um fork baseado no projeto original [`lksoumon/sigeducaFichaAnalitica`](https://github.com/lksoumon/sigeducaFichaAnalitica), criado por **Lucas S Monteiro**, mantido sob a licença [MIT](LICENSE).

## Novidades e melhorias deste fork (v2.4)

- **Mapa de todas as notas** atualizado:
  - Inclusão das linhas de **`1ºRec`** (após o 2º bimestre) e **`2ºRec`** (após o 4º bimestre).
  - Listagem dos alunos em **ordem alfabética por nome**.
  - Linha **`Média`** passando a ler diretamente a coluna **`MA`** da ficha individual (refletindo automaticamente notas alteradas por recomposição/conselho, sem recálculo manual).
  - Inclusão da linha **`MF` (Média Final)** logo abaixo de **`Média`**, exibindo o valor da coluna **`MF`** da ficha individual.
  - Linha **`P/Aprov.`** atualizada para considerar a regra de recomposição (substituindo a nota bimestral `< 6,0` pela nota de recomposição correspondente quando esta for maior) no cálculo dos pontos faltantes para atingir `24,00`.
- **Boletim Escolar** acumulado por bimestre, formatado para impressão em A4.
- **Gerar lista de alunos** com seleção personalizada de colunas (código, nome, turma, situação, naturalidade, nascimento, idade, filiação, data de matrícula e data de transferência).
- **Alunos Transferidos**: relatório com consulta da escola atual na rede estadual.

## Funcionalidades herdadas do projeto original

- Mapas de notas por bimestre (1º ao 4º) e notas finais.
- Verificação de alunos sem lançamento de notas até o bimestre selecionado.
- Migração/cópia de notas.
- Geração do Plano de Recomposição da Aprendizagem e Compensação de Ausências.
- Remoção de fichas de alunos transferidos da visualização atual.

## Como instalar

1. Instale a extensão [Tampermonkey](https://www.tampermonkey.net/) no seu navegador.
2. Clique no link de instalação direta abaixo:
   - [Instalar `FichaIndividualAnalitica.user.js`](https://raw.githubusercontent.com/davidraigo/sigeducaFichaAnalitica/main/FichaIndividualAnalitica.user.js)
3. Confirme a instalação no Tampermonkey e recarregue a página da ficha individual no Sigeduca (`hwgedteladocumento.aspx`).

## Licença

Distribuído sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
