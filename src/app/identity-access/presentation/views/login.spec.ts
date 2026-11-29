import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting,HttpTestingController} from '@angular/common/http/testing';
import {provideRouter} from '@angular/router';
import {of} from 'rxjs';
import {Login} from './login';
import {PublicSpringDemo} from '../../../shared/infrastructure/public-spring-demo';
describe('Login service preparation',()=>{
  beforeEach(()=>TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),{provide:PublicSpringDemo,useValue:{evaluationBase:of('https://api.example.test')}}]}));
  it('starts a single anonymous health request when opening the form without waiting for credentials',()=>{
    const fixture=TestBed.createComponent(Login);const component=fixture.componentInstance;component.ngOnInit();
    const http=TestBed.inject(HttpTestingController);const req=http.expectOne('https://api.example.test/health');
    expect(req.request.headers.has('Authorization')).toBeFalse();expect(req.request.body).toBeNull();
    expect(component.preparing()).toBeTrue();req.flush({status:'ok'});expect(component.preparing()).toBeFalse();
    http.verify();fixture.destroy();
  });
  it('cancels preparation if the user leaves the login screen',()=>{
    const fixture=TestBed.createComponent(Login);fixture.componentInstance.ngOnInit();
    const http=TestBed.inject(HttpTestingController);const req=http.expectOne('https://api.example.test/health');fixture.destroy();
    expect(req.cancelled).toBeTrue();http.verify();
  });
});
