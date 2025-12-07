# 🤖 DeepSeek Auto Comment for X/Twitter

Extensão para Chrome/Firefox que gera comentários automáticos inteligentes usando DeepSeek AI.

## ✨ Funcionalidades

- **🤖 Comentários automáticos** baseados no conteúdo do tweet
- **🧠 Inteligência Artificial** usando DeepSeek API (gratuita)
- **⚙️ Configuração completa** de estilo e limites
- **📊 Histórico de comentários** com busca e reutilização
- **✏️ Editor de prompt em tempo real**
- **🌍 Multi-idioma** (detecção automática)
- **🎨 Interface intuitiva** e fácil de usar
- **🔧 Ferramentas de debug** integradas

## 🚀 Instalação Rápida

### Método 1: Carregar como extensão não empacotada

1. **Baixe ou clone este repositório**
2. **Abra o Chrome** e vá para: `chrome://extensions/`
3. **Ative o "Modo do desenvolvedor"** (canto superior direito)
4. **Clique em "Carregar sem compactação"**
5. **Selecione a pasta** do projeto

### Método 2: Firefox
1. **Abra o Firefox** e vá para: `about:debugging#/runtime/this-firefox`
2. **Clique em "Carregar add-on temporário"**
3. **Selecione qualquer arquivo** da extensão

## 🔧 Configuração Inicial

### 1. Obtenha uma API Key GRATUITA:
1. Acesse: https://platform.deepseek.com
2. Cadastre-se (pode usar Google/GitHub)
3. Vá para **"API Keys"** no menu lateral
4. Clique em **"Create new API key"**
5. Copie a chave (começa com `sk-`)

### 2. Configure a extensão:
1. **Clique no ícone** da extensão na barra de ferramentas
2. **Cole sua API Key** no campo correspondente
3. **Clique em "Test"** para verificar a conexão
4. **Clique em "Save Settings"**

### 3. Ajuste as configurações (opcional):
- **Limites de texto**: Mínimo/máximo de palavras e caracteres
- **Estilo de resposta**: Emojis, pontuação, maiúsculas, etc.
- **Idioma**: Auto-detect ou idioma específico
- **Prompt personalizado**: Instruções específicas para a IA

## 🎯 Uso

### No Twitter/X:
1. **Navegue até qualquer tweet individual**
2. **Espere o botão "🤖 DeepSeek"** aparecer no canto inferior direito
3. **Clique no botão** para gerar um comentário
4. **Aguarde 3-5 segundos** enquanto a IA processa
5. **Revise o comentário** gerado (aparece automaticamente na caixa de resposta)
6. **Poste manualmente** se estiver satisfeito

### Recursos Avançados:
- **📊 Histórico**: Visualize todos os comentários gerados
- **📋 Copiar**: Copie comentários antigos para reutilizar
- **📥 Exportar**: Salve o histórico como JSON
- **🐛 Debug**: Ferramentas para solução de problemas

## ⚙️ Configurações Avançadas

### Text Length Limits:
- **Minimum words**: Número mínimo de palavras (1-50)
- **Maximum words**: Número máximo de palavras (1-250)
- **Maximum characters**: Limite absoluto de caracteres (10-500)

### Reply Style:
- ✅ **Allow emojis**: Permitir uso de emojis
- ✅ **Allow commas**: Permitir vírgulas
- ✅ **Start with uppercase**: Começar com letra maiúscula
- ✅ **End with period**: Terminar com ponto final
- ✅ **Allow questions**: Permitir perguntas

### Language Settings:
- 🌐 **Auto-detect**: Detecta automaticamente o idioma do tweet
- 🇺🇸 **English**: Sempre responder em inglês
- 🇧🇷 **Portuguese**: Sempre responder em português
- 🇪🇸 **Spanish**: Sempre responder em espanhol
- 🇫🇷 **French**: Sempre responder em francês

### Custom Prompts:
- **Custom Prompt**: Instruções específicas para cada geração
- **System Prompt**: Prompt principal do sistema da IA (editável em tempo real)

## 🆘 Solução de Problemas

### Problema 1: Botão não aparece
**Solução:**
1. Recarregue a página (F5)
2. Verifique se está em uma página de tweet individual (URL com `/status/`)
3. Confirme se a API Key está configurada e testada
4. Verifique o console (F12) para erros

### Problema 2: "API Error 401"
**Solução:**
1. Verifique se a API Key está correta
2. Gere uma nova API Key em platform.deepseek.com
3. Teste a conexão no popup da extensão

### Problema 3: Comentário não é inserido
**Solução:**
1. Certifique-se de estar LOGADO no Twitter/X
2. Tente clicar manualmente no botão "Reply" primeiro
3. Verifique se há bloqueadores de scripts na página

### Problema 4: Comentário muito longo
**Solução:**
1. Ajuste os limites nas configurações
2. Diminua "Max Words" e "Max Chars"
3. Ative "End with period" para cortes mais naturais

## 🔍 Debug e Diagnóstico

### Console do Chrome (F12):
```javascript
// Verificar se a extensão está carregada
chrome.runtime.getManifest()

// Verificar configurações
chrome.storage.local.get(['settings'], console.log)

// Forçar geração de comentário
deepSeekGenerator?.forceGenerateComment()

// Mostrar informações de debug
deepSeekGenerator?.showDebugInfo()