# Autoryzacja API (dla backendu)

Frontend Happy-Voucher wysyła do API dwa zabezpieczenia.

## 1. Token Firebase: każde żądanie

```
Authorization: Bearer <Firebase ID token>
```

- Odwiedzający strony dostają anonimowy token Firebase.
- Panel administratora wysyła token zalogowanego administratora.

Backend musi zweryfikować token przez Firebase Admin SDK i odrzucić żądanie
z kodem `401`, jeśli token jest nieważny:

```js
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

initializeApp({ projectId: "happy-voucher-7c4f2" });

async function verify(req) {
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  if (!token) throw Object.assign(new Error("Brak tokenu"), { status: 401 });
  return getAuth().verifyIdToken(token, true); // podpis, aud, iss, ważność
}
```

Frontend po odpowiedzi `401` raz odświeża token i ponawia żądanie.

## 2. Klucz API: tylko `/admin/*`

```
X-Api-Key: <wspólny klucz>
```

Administrator generuje klucz w panelu: Ustawienia → Połączenia → „Wygeneruj”
i przekazuje go bezpiecznym kanałem (nie mailem, nie w repozytorium). Backend
trzyma go w zmiennej środowiskowej, np. `HV_API_KEY`.

Dla `/admin/*` backend sprawdza wszystkie trzy warunki:

```js
import { timingSafeEqual } from "node:crypto";

const decoded = await verify(req);
const key = Buffer.from(req.headers["x-api-key"] || "");
const expected = Buffer.from(process.env.HV_API_KEY);
const keyOk = key.length === expected.length && timingSafeEqual(key, expected);
const adminOk =
  decoded.email === "krystek7313@gmail.com" && decoded.email_verified === true;
if (!keyOk || !adminOk) return res.status(403).json({ error: "Brak dostępu." });
```

Klucz nie trafia do przeglądarek odwiedzających. W Firestore leży w
`hvAdminSecrets/api`, a reguły pozwalają czytać go tylko administratorowi.

## CORS

Zezwól tylko na adresy strony:

```
Access-Control-Allow-Origin: https://happy-voucher-7c4f2.web.app
Access-Control-Allow-Headers: Authorization, Content-Type, X-Api-Key, Accept
Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE
```

Frontend nie wysyła ciasteczek (`credentials: "omit"`), więc
`Access-Control-Allow-Credentials` nie jest potrzebne.

## Endpointy wywoływane przez stronę

| Metoda | Ścieżka                   | Kto                                                |
| ------ | ------------------------- | -------------------------------------------------- |
| GET    | `/catalog`                | odwiedzający                                       |
| GET    | `/vouchers/{kod}`         | odwiedzający                                       |
| GET    | `/partners/{id}/slots`    | odwiedzający                                       |
| POST   | `/orders`, `/bookings`    | odwiedzający                                       |
| POST   | `/contact-messages`       | odwiedzający (`name`, `email`, `topic`, `message`) |
| GET    | `/admin/bootstrap`        | administrator + klucz                              |
| GET    | `/admin/contact-messages` | administrator + klucz                              |
