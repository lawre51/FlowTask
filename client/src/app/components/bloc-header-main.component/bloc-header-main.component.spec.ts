import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BlocHeaderMainComponent } from './bloc-header-main.component';

describe('BlocHeaderComponent', () => {
  let component: BlocHeaderMainComponent;
  let fixture: ComponentFixture<BlocHeaderMainComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BlocHeaderMainComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BlocHeaderMainComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
