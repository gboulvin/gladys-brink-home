# Brink Home

Ventilation Brink : pilotez et suivez votre ventilation Brink via le cloud Brink Home.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes. Cherchez **Brink Home** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Saisissez l'identifiant et le mot de passe de votre compte Brink Home (celui de l'application Brink Home ou de brink-home.com). L'intervalle de rafraîchissement est de 120 secondes par défaut (60 minimum). **Tester la connexion** vérifie le compte. L'intégration passe par le cloud (www.brink-home.com) : un accès internet est nécessaire.

## Utilisation

Chaque unité du compte apparaît comme un appareil, identifié par son numéro de série. Commandes : niveau de ventilation (0 à 3) et mode (automatique, manuel, vacances, fête, nuit) ; régler un niveau passe d'abord l'unité en manuel. Capteurs, publiés quand l'unité les remonte : températures d'air neuf, soufflé et extrait, humidité, CO2, débits d'air et jours depuis la remise à zéro du filtre. Le statut de connexion affiche un message distinct pour un mauvais mot de passe.

## Scènes et tableaux de bord

**Déclencheurs :** filtre à changer, alerte déclenchée, passerelle hors ligne (émis au changement, jamais de nouveau au redémarrage). **Actions :** régler le niveau de ventilation, régler le mode, rafraîchir les données. **Widget :** _État de la ventilation_ montre passerelle, niveau, mode, filtre et alertes, avec des boutons de niveau.

## Limites

L'API Brink Home n'est pas documentée : elle a été écrite d'après l'intégration communautaire Home Assistant et n'a pas encore été testée sur un vrai compte. Signalez tout problème.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-brink-home/issues).
