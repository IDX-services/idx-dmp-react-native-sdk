require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "react_native_idx_dmp_sdk"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["homepage"]
  s.license      = package["license"]
  s.authors      = package["author"]

  s.platforms    = { :ios => "15.0" }
  s.source       = { :git => "https://github.com/IDX-services/idx-dmp-react-native-sdk.git", :tag => "#{s.version}" }

  s.source_files = "ios/**/*.{h,m,mm,swift}"

  unless respond_to?(:spm_dependency, true)
    raise Pod::Informative, "Since 2.6.0 react-native-idx-dmp-sdk needs React Native 0.75 or newer on iOS: " \
      "its native core (IdxDmpSdk) is a Swift package added with React Native's `spm_dependency` helper, " \
      "which this React Native version does not have. Upgrade React Native, or stay on " \
      "react-native-idx-dmp-sdk 2.5.x, which uses the IdxDmp pod"
  end

  install_modules_dependencies(s)

  spm_dependency(s,
    url: 'https://github.com/IDX-services/idx-dmp-sp-sdk.git',
    requirement: {kind: 'exactVersion', version: '2.6.0'},
    products: ['DataManagerProvider']
  )
end
