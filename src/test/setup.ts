// Les tests vérifient les textes français : on fixe la langue, quelle que soit celle du navigateur simulé.
import { useLangStore } from '../i18n';

useLangStore.setState({ lang: 'fr' });
