/// <reference path="../pb_data/types.d.ts" />
//
// Cria o superusuário do PocketBase no primeiro boot, a partir do ambiente.
//
// FAIL-CLOSED, de propósito: sem `PB_SUPERUSER_EMAIL` e `PB_SUPERUSER_PASSWORD`
// definidos, a migration INTERROMPE o boot. Nunca gera um valor padrão, nunca
// deriva a senha de nada determinístico e nunca imprime o valor lido. Um
// superusuário com credencial previsível é pior do que um banco que não sobe:
// o segundo é visível na hora; o primeiro só aparece quando alguém entra.
//
// A mensagem nomeia as duas variáveis porque o erro nativo do PocketBase
// ("email: cannot be blank") não diz o que preencher nem onde.
migrate((app) => {
    const email = $os.getenv("PB_SUPERUSER_EMAIL")
    const senha = $os.getenv("PB_SUPERUSER_PASSWORD")

    if (!email || !senha) {
        throw new Error(
            "PB_SUPERUSER_EMAIL e PB_SUPERUSER_PASSWORD precisam estar no ambiente " +
            "para criar o superusuário do PocketBase. Defina as duas em " +
            "apps/pocketbase/.env (ver .env.example) e suba de novo."
        )
    }

    const superusers = app.findCollectionByNameOrId("_superusers")
    const record = new Record(superusers)

    record.set("email", email)
    record.set("password", senha)

    app.save(record)
})
