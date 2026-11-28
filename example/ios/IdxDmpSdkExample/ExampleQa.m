#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(ExampleQa, NSObject)

RCT_EXTERN_METHOD(saveProviderId:(NSString *)providerId)
RCT_EXTERN_METHOD(copyToClipboard:(NSString *)text)
RCT_EXTERN_METHOD(readSdkLog:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(requestAtt:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(requestLocation:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(permissionStatus:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)

@end
