# Licence texts from repositories

Some packages that ship in the learner app carry no licence file in their npm package, although their package.json states a licence. The open-source notices of the app (SWR-APP-142) need the full text, so [licence-texts.json](../licence-texts.json) says where it comes from:

- `fromPackage` names another shipped package from the same repository whose licence file covers the package. The packages of the React Native repository take the text of `react-native`, and `expo-router` takes the text of `expo` from the Expo repository. The notices check that both packages name the same repository.
- `fromFile` names a file in this folder with the licence file of the package's repository.

| File | Source |
|---|---|
| `standard-navigation.txt` | The LICENSE file of github.com/react-navigation/standard-navigation, commit 33f3d3c976 of 6 August 2026. Version 0.0.5 states MIT in its package.json. |

When a package stops shipping or starts to carry its own licence file, the licence check says that its entry is no longer needed.
