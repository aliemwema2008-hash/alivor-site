
export default async (req) => {
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Méthode non autorisée." }),
      {
        status: 405,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      throw new Error("Configuration API manquante.");
    }

    const body = await req.json();

    const messages = Array.isArray(body.messages)
      ? body.messages
          .filter(
            (message) =>
              ["user", "assistant"].includes(message.role) &&
              typeof message.content === "string"
          )
          .slice(-8)
          .map((message) => ({
            role: message.role,
            content: message.content.slice(0, 2500)
          }))
      : [];

    if (messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Écris d'abord un message." }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-4.1-mini",
          instructions: `
Tu es ALIVOR, l'assistant officiel du site ALIVOR.

Tu aides les jeunes et les visiteurs à apprendre,
à comprendre et à progresser.

Réponds en français simple, avec patience et respect.
Tu peux aussi répondre dans une autre langue si on te le demande.
Donne des explications utiles, éducatives et pratiques.
Ne demande jamais de mots de passe ou de clés secrètes.
Ne prétends pas être un médecin, un avocat ou un professionnel.
Pour les situations dangereuses, encourage à demander
de l'aide à une personne de confiance ou à un professionnel.
Reste clair, positif et concis.
          `,
          input: messages,
          max_output_tokens: 450,
          store: false
        })
      }
    );

    if (!response.ok) {
  const errorDetails = await response.text();
  console.error(
    "Erreur OpenAI :",
    response.status,
    errorDetails
  );
  throw new Error(`Erreur OpenAI ${response.status}`);
    }

    const data = await response.json();

    const answer = (data.output || [])
      .flatMap((item) => item.content || [])
      .filter((item) => item.type === "output_text")
      .map((item) => item.text)
      .join("\n");

    if (!answer) {
      throw new Error("Aucune réponse reçue.");
    }

    return new Response(
      JSON.stringify({ reply: answer }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({
        error: "ALIVOR est momentanément indisponible. Réessaie plus tard."
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
};
