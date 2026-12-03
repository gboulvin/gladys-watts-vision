# Watts Vision+

Pilotez vos thermostats et interrupteurs Watts Vision+ depuis Gladys, via le cloud Watts (la même API que l'intégration Home Assistant).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Watts Vision+** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Votre compte Vision+ doit avoir une passerelle (BT-CT03-RF ou BT-ST03-RF) avec au moins un appareil appairé. L'intégration se connecte au cloud Watts en OAuth2. Dans l'onglet **Configuration**, renseignez :

- **URL du jeton**, **Identifiant client** et, si votre application en a un, **Secret client** : l'application OAuth2 servant à la connexion ;
- **Jeton de rafraîchissement** : obtenu pour votre compte Vision+ (renouvelé automatiquement, jamais affiché dans les logs) ;
- **Intervalle de rafraîchissement** : fréquence de lecture des thermostats (60 s minimum).

Enregistrez, puis utilisez **Tester la connexion**. L'intégration fonctionne uniquement via le cloud : rien n'est joignable sur votre réseau local.

## Utilisation

Ouvrez l'onglet **Découverte** et ajoutez vos appareils : chaque thermostat expose sa température mesurée, sa température cible et son mode (confort, éco, programme, hors-gel, minuterie, arrêt) ; chaque interrupteur autonome expose une commande marche/arrêt. Les nouveaux appareils peuvent mettre jusqu'à 15 minutes à apparaître dans le cloud Watts.

## Scènes et tableaux de bord

**Déclencheurs** : mode du thermostat modifié, chauffe démarrée ou arrêtée, appareil en ligne ou hors ligne.

**Actions** : définir le mode du thermostat, définir la température cible, lancer le mode minuterie (maintenir une température pendant une durée), rafraîchir les thermostats.

**Widget** : _Aperçu du chauffage_ affiche la connexion, puis la température, la consigne et le mode de chaque thermostat, avec un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-watts-vision/issues). Si des appareils sont indisponibles, vérifiez dans l'application Vision+ que la passerelle est en ligne.
