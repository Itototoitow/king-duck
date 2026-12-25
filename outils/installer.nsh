; À la désinstallation, on retire l'adresse kingduck:// de Windows (pas pendant une mise à jour).
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegKey HKCU "Software\Classes\kingduck"
  ${endIf}
!macroend
