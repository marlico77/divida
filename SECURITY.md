# Segurança do Reparte

- Não adicione `data/`, `.encryption-key`, arquivos `.env`, chaves Pix ou tokens reais ao controle de versão.
- Não publique a pasta `data/` por nginx, CDN, Sites, hospedagem de arquivo estático ou outro servidor.
- Use HTTPS em rede compartilhada e na Internet. Os cookies só recebem `Secure` quando o Node vê uma conexão TLS ou quando `TRUST_PROXY=1` e um proxy confiável informa `X-Forwarded-Proto: https`.
- Gere uma chave única, com 32 bytes aleatórios, para `REPARTE_ENCRYPTION_KEY`. Proteja e faça backup separado da chave e do SQLite.
- Se a chave for perdida, chaves Pix existentes não podem ser recuperadas. Se houver suspeita de exposição, pare o app, revogue o acesso ao host, altere a chave de implantação e cadastre de novo os Pix afetados.
- O token do dispositivo é um bearer de acesso ao grupo; mantenha a sessão do navegador privada. Este MVP ainda não tem revogação remota de sessão perdida.
- Convites dão acesso ao grupo. Compartilhe-os apenas com quem deve participar. Revogar/criar novo convite não encerra sessões existentes dos participantes.
- O app registra nomes, despesas e dados Pix. Defina rotina de backup/retenção e remova a pasta de dados de acordo com a necessidade do grupo.
- O SQLite é adequado para instalação única e carga moderada. Para várias instâncias de servidor, migre para uma base central com concorrência e backups gerenciados antes de escalar.
