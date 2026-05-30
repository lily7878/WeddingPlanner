# Setup & Run Instructions

## Frontend

```bash
npm.cmd install
npm.cmd run dev
```

---

## Server / API

```bash
cd D:\Facultate\An_3\TD\Proiect\server
npm.cmd install
npm.cmd run dev
```

## Date de Logare Sample

### Admin
- Email: `admin@everafter.local`
- Parola: `admin123`
- Acces: Admin Dashboard
- Ruta: `/admin-dashboard`

### Cont cuplu / planner demo
Pentru conturile normale, aplicația permite creare cont din pagina principală.

Exemplu:
- First Name: `Ana`
- Last Name: `Planner`
- Email: `ana.planner@example.com`
- Parola: `ana123`
- Rol: `Couple / Planner`

### Conturi demo existente

Aceste conturi exista deja in aplicatie si pot fi folosite direct la login:

| Email | Parola | Eveniment demo |
| --- | --- | --- |
| `ana.planner@example.com` | `ana123` | Ana & Vlad Wedding |
| `bianca.planner@example.com` | `bianca123` | Bianca & Matei Wedding |
| `calin.planner@example.com` | `calin123` | Mara & Andrei Wedding |
| `diana.planner@example.com` | `diana123` | Diana & Radu Wedding |


## Evenimente Sample

### 1. Ana & Vlad Wedding
- Event ID: `1`
- Tip: `Wedding`
- Data: `2026-06-20`
- Venue ID: `1`
- Event Hall: `Rosewood Gardens`
- Menu ID: `1`
- Meniu: `Garden Romance Menu`
- Invitați estimați: `120`
- Invitați introduși în DB: `8`
- Buget total: `$42,000`
- Status: `confirmed`
- Creat de: `ana.planner@example.com`
- Notes: `Outdoor ceremony followed by dinner in the glass pavilion.`

### 2. Bianca & Matei Wedding
- Event ID: `2`
- Tip: `Wedding`
- Data: `2026-08-08`
- Venue ID: `2`
- Event Hall: `The Grand Ballroom`
- Menu ID: `2`
- Meniu: `Grand Ballroom Signature`
- Invitați estimați: `180`
- Invitați introduși în DB: `8`
- Buget total: `$68,000`
- Status: `confirmed`
- Creat de: `bianca.planner@example.com`
- Notes: `Formal evening wedding with seated dinner and live band.`

### 3. Mara & Andrei Wedding
- Event ID: `3`
- Data: `2026-09-12`
- Event Hall: `Lakeside Pavilion`
- Invitați estimați: `75`
- Buget total: `$28,000`
- Status: `pending`
- Detalii: eveniment simplu, fără invitați introduși încă.

### 4. Diana & Radu Wedding
- Event ID: `4`
- Data: `2026-10-04`
- Event Hall: `Vineyard Estate`
- Invitați estimați: `95`
- Buget total: `$35,000`
- Status: `pending`
- Detalii: meniu și furnizori încă neselectați.

### 5. Ioana & Paul Wedding
- Event ID: `5`
- Data: `2026-11-21`
- Event Hall: `To be decided`
- Invitați estimați: `140`
- Buget total: `$50,000`
- Status: `pending`
- Detalii: eveniment nou, cu sala încă nealeasă.
